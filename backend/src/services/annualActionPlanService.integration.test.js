const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('crypto');
const { sequelize } = require('../config/database');
const models = require('../models');
const { createAnnualActionPlanService } = require('./annualActionPlanService');

test('annual projection preserves existing next-year work, separates execution, versions updates, honors deletions and stays in its PED',
  { skip: process.env.SIAC_TEST_LOCAL_ANNUAL !== 'true' }, async t => {
    assert.ok(['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST), 'Integration test requires a loopback database');
    const { StrategicPlan: Ped, StrategicTerm: Term, StrategicCatalogItem: Unit, StrategicActionPlan: Plan,
      StrategicActionItem: Item, StrategicMonitoringResult: Monitoring, StrategicAnnualCarryForward: Receipt,
      StrategicMonitoringPeriod: Period, User } = models;
    await Receipt.sync(); // Only the new table; no alteration of existing annual data.
    await models.StrategicAnnualProjectionJob.sync();
    await models.StrategicAnnualOriginReview.sync();
    const transaction = await sequelize.transaction();
    const suffix = randomUUID().slice(0, 8);
    const jobs = [];
    const schema = { fields: [{ key: 'budget', data_type: 'currency' }] };
    const facade = { query: (...args) => sequelize.query(...args),
      transaction: work => sequelize.transaction({ transaction }, work) };
    const service = createAnnualActionPlanService({ models, sequelize: facade, captureSchema: async () => schema,
      enqueueRepository: async (termId, createdBy, tx) => {
        assert.ok(tx);
        await require('./strategicPlanningDriveService').enqueueActionRepositorySync({ termId, createdBy,
          transaction: tx, reason: 'annual_carry_forward_test' });
        jobs.push(termId);
      } });
    try {
      const user = await User.findOne({ where: { estado: 'activo' }, attributes: ['id'], transaction });
      assert.ok(user, 'A local active user is required');
      const ped = await Ped.create({ code: `ANNUAL-TEST-${suffix}`, name: 'Annual isolated test',
        starts_on: '2022-01-01', ends_on: '2029-12-31', status: 'active' }, { transaction });
      const terms = [];
      for (const year of [2026, 2027, 2028, 2029]) terms.push(await Term.create({ strategic_plan_id: ped.id, year,
        name: `Test ${year}`, starts_on: `${year}-01-01`, ends_on: `${year}-12-31`, status: 'planned' }, { transaction }));
      const unit = await Unit.create({ strategic_plan_id: ped.id, catalog_type: 'organizational_unit', code: 'R991', name: 'Annual test unit' }, { transaction });
      const legacyUnit = await Unit.create({ strategic_plan_id: ped.id, catalog_type: 'organizational_unit', code: 'LEG-R991', name: 'Historical annual test unit' }, { transaction });
      const createPlan = (term, extra = {}) => Plan.create({ term_id: term.id, catalog_item_id: unit.id,
        code: `${suffix}-${term.year}`, title: 'Test plan', status: 'active', responsible_user_id: user.id,
        created_by: user.id, metadata: { form_schema: schema, custom_setting: 'keep' }, ...extra }, { transaction });
      const source = await createPlan(terms[0], { catalog_item_id: legacyUnit.id });
      const target = await createPlan(terms[1], { status: 'convocation' });
      const createItem = (plan, activity, extra = {}) => Item.create({ action_plan_id: plan.id, code: 'ACT-test', activity,
        indicator: 'Informe', target: '100%', starts_on: `${plan.term_id === terms[0].id ? 2026 : 2027}-02-01`,
        ends_on: `${plan.term_id === terms[0].id ? 2026 : 2027}-11-30`, created_by: user.id, ...extra }, { transaction });
      const first = await createItem(source, 'Actividad ya proyectada');
      const existing = await createItem(target, first.activity);
      const existingSnapshot = existing.toJSON();
      const second = await createItem(source, 'Actividad faltante', { current_progress: 75, custom_values: {
        budget: 300, monitoring_indicators: { S1: { resultado: { progress: 75 } } },
        official_observations: { S1: { text: 'solo 2026' } }, total_progress: 75, legacy_plan_accion_id: 100 } });
      const period = await Period.create({ term_id: terms[0].id, code: 'S1', name: 'S1', starts_on: '2026-01-01',
        ends_on: '2026-07-31', position: 1 }, { transaction });
      await Monitoring.create({ action_item_id: second.id, monitoring_period_id: period.id, physical_progress: 75,
        observations: 'Solo origen', created_by: user.id }, { transaction });
      const locked = createAnnualActionPlanService({ models, captureSchema: async () => schema,
        sequelize: { ...facade, query: (sql, options) => sql.includes('pg_try_advisory_xact_lock')
          ? Promise.resolve([[{ acquired: false }]]) : sequelize.query(sql, options) } });
      assert.equal((await locked.syncPlan(source.id, { year: 2026 })).createdItems, 0);
      assert.equal(await Receipt.count({ where: { source_plan_id: source.id }, transaction }), 0);
      const preview = await service.syncPlan(source.id, { year: 2026, dryRun: true });
      assert.equal(preview.createdItems, 1);
      assert.equal(preview.matchedItems, 1);
      assert.equal(await Item.count({ where: { action_plan_id: target.id }, transaction }), 1);
      assert.equal(await Receipt.count({ where: { source_plan_id: source.id }, transaction }), 0);
      let report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdPlans, 0);
      assert.equal(report.createdItems, 1);
      assert.equal(report.matchedItems, 1);
      await existing.reload({ transaction });
      assert.deepEqual(existing.toJSON(), existingSnapshot);

      // A registered zero in the destination is real execution, not permission
      // to overwrite or reset that annual record.
      const tracked = await createItem(source, 'Actividad con seguimiento destino');
      await service.syncPlan(source.id, { year: 2026 });
      const trackedCopy = await Item.findOne({ where: { action_plan_id: target.id, activity: tracked.activity }, transaction });
      const targetPeriod = await Period.create({ term_id: terms[1].id, code: 'S2', name: 'S2',
        starts_on: '2027-08-01', ends_on: '2027-12-31', position: 2 }, { transaction });
      await Monitoring.create({ action_item_id: trackedCopy.id, monitoring_period_id: targetPeriod.id,
        physical_progress: 0, observations: 'Observación exclusiva 2027', created_by: user.id }, { transaction });
      await tracked.update({ target: 'Nueva meta desde 2026' }, { transaction });
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdItems, 1);
      await trackedCopy.reload({ transaction });
      assert.equal(trackedCopy.target, '100%');
      const targetResult = await Monitoring.findOne({ where: { action_item_id: trackedCopy.id }, transaction });
      assert.equal(Number(targetResult.physical_progress), 0);
      assert.equal(targetResult.observations, 'Observación exclusiva 2027');

      // A mid-copy failure rolls back items, versions and receipts together;
      // the next regular tick can safely retry the same source version.
      await createItem(source, 'Actividad para reintento transaccional');
      const beforeItems = await Item.count({ where: { action_plan_id: target.id }, transaction });
      const beforeReceipts = await Receipt.count({ where: { source_plan_id: source.id }, transaction });
      const failing = createAnnualActionPlanService({ models: { ...models, StrategicAuditEvent: {
        create: async () => { throw new Error('simulated audit failure'); }
      } }, sequelize: facade, captureSchema: async () => schema });
      await assert.rejects(failing.syncPlan(source.id, { year: 2026 }), /simulated audit failure/);
      assert.equal(await Item.count({ where: { action_plan_id: target.id }, transaction }), beforeItems);
      assert.equal(await Receipt.count({ where: { source_plan_id: source.id }, transaction }), beforeReceipts);
      const queueFailure = createAnnualActionPlanService({ models, sequelize: facade, captureSchema: async () => schema,
        enqueueRepository: async () => { throw new Error('simulated outbox failure'); } });
      await assert.rejects(queueFailure.syncPlan(source.id, { year: 2026 }), /simulated outbox failure/);
      assert.equal(await Item.count({ where: { action_plan_id: target.id }, transaction }), beforeItems);
      assert.equal(await Receipt.count({ where: { source_plan_id: source.id }, transaction }), beforeReceipts);
      assert.equal((await service.syncPlan(source.id, { year: 2026 })).createdItems, 1);

      // Entering review protects an automatic copy even if its text has not
      // yet been edited and there are no monitoring records.
      const reviewedSource = await createItem(source, 'Actividad en revisión del plan siguiente');
      await service.syncPlan(source.id, { year: 2026 });
      const reviewedCopy = await Item.findOne({ where: { action_plan_id: target.id, activity: reviewedSource.activity }, transaction });
      await target.update({ status: 'technical_review' }, { transaction });
      await reviewedSource.update({ target: 'Nueva propuesta desde origen' }, { transaction });
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.updatedItems, 0);
      assert.equal(report.createdItems, 0);
      assert.equal(report.requiresReview, true);
      await reviewedCopy.reload({ transaction });
      assert.equal(reviewedCopy.target, '100%');
      await target.update({ status: 'convocation' }, { transaction });
      assert.equal((await service.syncPlan(source.id, { year: 2026 })).createdItems, 1);
      await target.reload({ transaction });
      assert.equal(target.status, 'convocation');
      assert.equal(target.metadata.custom_setting, 'keep');
      let copies = await Item.findAll({ where: { action_plan_id: target.id }, transaction });
      const copy = copies.find(item => item.activity === 'Actividad faltante');
      assert.match(copy.code, /^2027-R991-\d+$/);
      assert.match(copy.indicator, /^R-2027-R991-\d+ Informe$/);
      assert.equal(copy.starts_on, '2027-02-01');
      assert.equal(copy.current_progress, null);
      assert.equal(copy.custom_values.budget, 300);
      for (const key of ['monitoring_indicators', 'official_observations', 'total_progress', 'legacy_plan_accion_id']) assert.equal(copy.custom_values[key], undefined);
      assert.equal(await Monitoring.count({ where: { action_item_id: copy.id }, transaction }), 0);
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdItems + report.updatedItems, 0);

      // Even an untouched automatic copy is retained: every changed source
      // becomes a distinct next-year activity with its own code.
      await second.update({ activity: 'Actividad faltante actualizada' }, { transaction });
      report = await service.syncPlan(source.id, { year: 2026, dryRun: true });
      assert.equal(report.createdItems, 1);
      assert.equal(report.updatedItems, 0);
      await copy.reload({ transaction });
      assert.equal(copy.activity, 'Actividad faltante');
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdItems, 1);
      assert.equal(report.updatedItems, 0);
      await copy.reload({ transaction });
      assert.equal(copy.activity, 'Actividad faltante');
      const updatedCopy = await Item.findOne({ where: { action_plan_id: target.id, activity: second.activity }, transaction });
      assert.ok(updatedCopy && updatedCopy.id !== copy.id && updatedCopy.code !== copy.code);

      // Destination edits stay independent; later source changes are new rows.
      await copy.update({ target: 'Meta propia de 2027' }, { transaction });
      await second.reload({ transaction });
      assert.equal(second.target, '100%');
      await second.update({ activity: 'Nueva revisión desde 2026' }, { transaction });
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdItems, 1);
      await copy.reload({ transaction });
      assert.equal(copy.target, 'Meta propia de 2027');
      copies = await Item.findAll({ where: { action_plan_id: target.id }, transaction });
      const latest = copies.find(item => item.activity === second.activity);
      assert.ok(latest && latest.id !== copy.id);
      await latest.update({ deleted_at: new Date() }, { transaction });
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdItems, 0);
      await second.update({ deleted_at: new Date() }, { transaction });
      await service.syncPlan(source.id, { year: 2026 });
      await copy.reload({ transaction });
      assert.equal(copy.deleted_at, null);

      // Existing manual work is never overwritten, even when an earlier exact
      // match established a receipt linking it to the original activity.
      await first.update({ target: 'Otro objetivo' }, { transaction });
      report = await service.syncPlan(source.id, { year: 2026 });
      assert.equal(report.createdItems, 1);
      await existing.reload({ transaction });
      assert.deepEqual(existing.toJSON(), existingSnapshot);

      // Future years do not cascade before becoming the current year.
      report = await service.syncPlan(target.id, { year: 2026 });
      assert.equal(report.createdPlans, 0);
      await target.update({ status: 'active' }, { transaction });
      report = await service.syncPlan(target.id, { year: 2027 });
      assert.equal(report.createdPlans, 1);
      const next = await Plan.findOne({ where: { term_id: terms[2].id, catalog_item_id: unit.id }, transaction });
      assert.ok(next);
      assert.equal(next.status, 'convocation');
      assert.equal(next.responsible_user_id, user.id);
      assert.equal(next.activated_at, null);
      await next.update({ deleted_at: new Date() }, { transaction });
      report = await service.syncPlan(target.id, { year: 2027 });
      assert.equal(report.createdPlans + report.createdItems, 0);
      await target.reload({ transaction });
      assert.equal(target.deleted_at, null);

      // Older manually configured dependencies may have DEP-name rather than
      // Rxx identities. They must still receive an independent annual plan.
      const descriptiveUnit = await Unit.create({ strategic_plan_id: ped.id, catalog_type: 'organizational_unit',
        code: 'DEP-PROCESOS-INFORMACION', name: 'Dependencia descriptiva' }, { transaction });
      const descriptiveSource = await createPlan(terms[0], { catalog_item_id: descriptiveUnit.id, code: `${suffix}-descriptive` });
      await Item.bulkCreate([1, 2].map(number => ({ action_plan_id: descriptiveSource.id, code: `ACT-00${number}`,
        activity: `Actividad descriptiva ${number}`, indicator: 'Informe anual', target: '100%',
        starts_on: '2026-01-01', ends_on: '2026-12-31', created_by: user.id })), { transaction });
      report = await service.syncPlan(descriptiveSource.id, { year: 2026 });
      assert.equal(report.createdPlans, 1);
      assert.equal(report.createdItems, 2);
      const descriptiveTarget = await Plan.findOne({ where: { term_id: terms[1].id, catalog_item_id: descriptiveUnit.id }, transaction });
      const descriptiveCopies = await Item.findAll({ where: { action_plan_id: descriptiveTarget.id }, transaction });
      assert.equal(new Set(descriptiveCopies.map(item => item.code)).size, 2);
      for (const item of descriptiveCopies) {
        assert.match(item.code, /^2027-DEP-PROCESOS-INFORMACION-00[12]$/);
        assert.equal(item.indicator, 'Informe anual');
        assert.equal(item.current_progress, null);
      }
      assert.equal((await service.syncPlan(descriptiveSource.id, { year: 2026 })).createdItems, 0);

      // The final PED year, an inactive PED and a closed destination are inert.
      const final = await createPlan(terms[3]);
      assert.equal((await service.syncPlan(final.id, { year: 2029 })).createdPlans, 0);
      await terms[1].update({ status: 'closed' }, { transaction });
      assert.equal((await service.syncPlan(source.id, { year: 2026 })).createdItems, 0);
      await terms[1].update({ status: 'planned' }, { transaction });
      await ped.update({ status: 'draft' }, { transaction });
      assert.equal((await service.syncPlan(source.id, { year: 2026 })).createdItems, 0);
      assert.ok(jobs.length > 0);
      assert.equal(await models.StrategicSyncJob.count({ where: { entity_type: 'action_repository_term',
        entity_id: terms[1].id, status: 'queued' }, transaction }), 1);
      await t.test('preserves 65 projected plans against 60 current plans and projects all 65 when they execute in 2027', () =>
        require('./annualActionPlanCohortChecks')({ models, sequelize, transaction, userId: user.id, suffix }));
      await t.test('durable versions survive midnight, require review in official plans and expose retry status safely', () =>
        require('./annualProjectionQueueChecks')({ models, sequelize, transaction, userId: user.id, suffix,
          makeService: () => createAnnualActionPlanService({ models, sequelize: facade, captureSchema: async () => schema }) }));
    } finally {
      await transaction.rollback();
      assert.equal(await Ped.count({ where: { code: `ANNUAL-TEST-${suffix}` } }), 0);
      assert.equal(await Ped.count({ where: { code: `COHORT-${suffix}` } }), 0);
      assert.equal(await Ped.count({ where: { code: `QUEUE-${suffix}` } }), 0);
      await sequelize.close();
    }
  });
