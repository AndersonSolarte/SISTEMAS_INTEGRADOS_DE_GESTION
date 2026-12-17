// Transactional integration scenario used by annualActionPlanService's tests.
const assert = require('node:assert/strict');
const { Op } = require('sequelize');
const { createAnnualActionPlanService } = require('./annualActionPlanService');

module.exports = async function verifyAnnualCohort({ models, sequelize, transaction, userId, suffix }) {
  const { StrategicPlan: Ped, StrategicTerm: Term, StrategicCatalogItem: Unit,
    StrategicActionPlan: Plan, StrategicActionItem: Item, StrategicMonitoringPeriod: Period,
    StrategicMonitoringResult: Monitoring } = models;
  const ped = await Ped.create({ code: `COHORT-${suffix}`, name: 'Cohort 60/65',
    starts_on: '2022-01-01', ends_on: '2029-12-31', status: 'active' }, { transaction });
  const terms = await Term.bulkCreate([2026, 2027, 2028, 2029].map(year => ({
    strategic_plan_id: ped.id, year, name: `Cohort ${year}`, starts_on: `${year}-01-01`,
    ends_on: `${year}-12-31`, status: year === 2026 ? 'active' : 'planned'
  })), { transaction });
  const units = await Unit.bulkCreate(Array.from({ length: 65 }, (_, index) => ({
    strategic_plan_id: ped.id, catalog_type: 'organizational_unit', code: `R${800 + index}`,
    name: `Cohort dependency ${index + 1}`
  })), { transaction });
  const schema = { fields: [{ key: 'budget', data_type: 'currency' }] };
  const source = await Plan.bulkCreate(units.slice(0, 60).map((unit, index) => ({
    term_id: terms[0].id, catalog_item_id: unit.id, code: `${suffix}-2026-${index}`,
    title: `Cohort 2026 ${index}`, status: 'active', responsible_user_id: userId, created_by: userId,
    metadata: { form_schema: schema }
  })), { transaction });
  const projected = await Plan.bulkCreate(units.map((unit, index) => ({
    term_id: terms[1].id, catalog_item_id: unit.id, code: `${suffix}-2027-${index}`,
    title: `Already projected 2027 ${index}`, status: 'convocation', responsible_user_id: userId,
    created_by: userId, metadata: { form_schema: schema, keep_existing_2027: `existing-${index}` }
  })), { transaction });
  for (const [index, plan] of source.entries()) await Item.create({
    action_plan_id: plan.id, code: 'ACT-source', activity: `Activity ${index}`, indicator: 'Informe', target: '100%',
    starts_on: '2026-01-01', ends_on: '2026-12-31', created_by: userId, custom_values: { budget: index + 100 }
  }, { transaction });
  for (const [index, plan] of projected.entries()) await Item.create({
    action_plan_id: plan.id, code: 'ACT-projected', activity: `Activity ${index}`, indicator: 'Informe', target: '100%',
    starts_on: '2027-01-01', ends_on: '2027-12-31', created_by: userId, custom_values: { budget: index + 100 }
  }, { transaction });
  const values = async (Model, where) => (await Model.findAll({ where, transaction, order: [['id', 'ASC']] })).map(row => row.toJSON());
  const beforePlans2027 = await values(Plan, { term_id: terms[1].id });
  const beforeItems2027 = await values(Item, { action_plan_id: { [Op.in]: projected.map(plan => plan.id) } });
  const beforePlans2026 = await values(Plan, { term_id: terms[0].id });
  const period = await Period.create({ term_id: terms[1].id, code: 'S2', name: 'Cohort S2',
    starts_on: '2027-08-01', ends_on: '2027-12-31', position: 2 }, { transaction });
  const extraItem = beforeItems2027.find(item => item.action_plan_id === projected[64].id);
  const extraMonitoring = await Monitoring.create({ action_item_id: extraItem.id, monitoring_period_id: period.id,
    physical_progress: 40, observations: 'Exclusive annual record 2027', created_by: userId }, { transaction });
  const originalMonitoring = extraMonitoring.toJSON();

  // Scope the top-level reads to this uncommitted fixture. The projection and
  // all writes still use the real models, PostgreSQL locks and savepoints.
  const service = createAnnualActionPlanService({ sequelize: {
    query: (...args) => sequelize.query(...args),
    transaction: work => sequelize.transaction({ transaction }, work)
  }, models: { ...models,
    StrategicTerm: { findAll: options => Term.findAll({ ...options, transaction,
      where: { ...options.where, strategic_plan_id: ped.id } }),
    findByPk: Term.findByPk.bind(Term), findOne: Term.findOne.bind(Term) },
    StrategicActionPlan: { findAll: options => Plan.findAll({ ...options, transaction: options.transaction || transaction }),
      findByPk: Plan.findByPk.bind(Plan), create: Plan.create.bind(Plan), count: Plan.count.bind(Plan) }
  }, captureSchema: async () => schema });
  const sum = (reports, key) => reports.reduce((total, row) => total + (row[key] || 0), 0);
  const counts = async () => Promise.all(terms.map(term => Plan.count({ where: { term_id: term.id, deleted_at: null }, transaction })));

  let reports = await service.reconcile({ now: new Date('2026-12-17T17:00:00Z') });
  assert.equal(reports.length, 60);
  assert.ok(reports.every(row => !row.error));
  assert.equal(sum(reports, 'createdPlans'), 0);
  assert.equal(sum(reports, 'createdItems'), 0);
  assert.deepEqual(await counts(), [60, 65, 0, 0]);
  assert.deepEqual(await values(Plan, { term_id: terms[1].id }), beforePlans2027);
  assert.deepEqual(await values(Item, { action_plan_id: { [Op.in]: projected.map(plan => plan.id) } }), beforeItems2027);

  // A missing activity is added; the five additional annual plans are retained.
  await Item.create({ action_plan_id: source[0].id, code: 'ACT-extra', activity: 'Missing in 2027', indicator: 'Nuevo informe',
    target: '12', starts_on: '2026-01-01', ends_on: '2026-12-31', created_by: userId }, { transaction });
  reports = await service.reconcile({ now: new Date('2027-01-01T04:59:59Z') }); // Still December 31 in Colombia.
  assert.equal(sum(reports, 'createdItems'), 1);
  assert.deepEqual(await counts(), [60, 65, 0, 0]);
  reports = await service.reconcile({ now: new Date('2027-01-01T04:59:59Z') });
  assert.equal(sum(reports, 'createdItems') + sum(reports, 'updatedItems'), 0);

  // January does not approve a plan: normal concertation/approval remains
  // necessary before projected plans act as the next year's execution source.
  reports = await service.reconcile({ now: new Date('2027-01-01T05:00:01Z') });
  assert.equal(reports.length, 0);
  assert.deepEqual(await counts(), [60, 65, 0, 0]);
  await Plan.update({ status: 'active' }, { where: { id: { [Op.in]: projected.map(plan => plan.id) } }, transaction });
  await terms[0].update({ status: 'closed' }, { transaction });
  await terms[1].update({ status: 'active' }, { transaction });
  const runningPlans2027 = await values(Plan, { term_id: terms[1].id });
  const runningItems2027 = await values(Item, { action_plan_id: { [Op.in]: projected.map(plan => plan.id) } });
  reports = await service.reconcile({ now: new Date('2027-01-01T05:00:01Z') });
  assert.equal(reports.length, 65);
  assert.ok(reports.every(row => !row.error));
  assert.equal(sum(reports, 'createdPlans'), 65);
  assert.equal(sum(reports, 'createdItems'), 66);
  assert.deepEqual(await counts(), [60, 65, 65, 0]);
  const nextPlans = await Plan.findAll({ where: { term_id: terms[2].id }, transaction });
  assert.ok(units.slice(60).every(unit => nextPlans.some(plan => plan.catalog_item_id === unit.id)));
  const nextItems = await Item.findAll({ where: { action_plan_id: { [Op.in]: nextPlans.map(plan => plan.id) } }, transaction });
  assert.ok(nextItems.every(item => item.current_progress == null));
  assert.equal(await Monitoring.count({ where: { action_item_id: { [Op.in]: nextItems.map(item => item.id) } }, transaction }), 0);
  await extraMonitoring.reload({ transaction });
  assert.deepEqual(extraMonitoring.toJSON(), originalMonitoring);
  assert.deepEqual(await values(Plan, { term_id: terms[0].id }), beforePlans2026);
  assert.deepEqual(await values(Plan, { term_id: terms[1].id }), runningPlans2027);
  assert.deepEqual(await values(Item, { action_plan_id: { [Op.in]: projected.map(plan => plan.id) } }), runningItems2027);
  reports = await service.reconcile({ now: new Date('2027-01-02T12:00:00Z') });
  assert.equal(sum(reports, 'createdPlans') + sum(reports, 'createdItems') + sum(reports, 'updatedItems'), 0);
  assert.deepEqual(await counts(), [60, 65, 65, 0]);
};
