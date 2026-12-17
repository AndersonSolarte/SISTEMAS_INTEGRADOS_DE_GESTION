const assert = require('node:assert/strict');
const { createAnnualQueue } = require('./annualActionPlanQueue');
const { canEditAnnualRevision } = require('./annualActionPlanDuplicatePolicy');

module.exports = async function verifyAnnualQueue({ models, sequelize, transaction, userId, suffix, makeService }) {
  const { StrategicPlan: Ped, StrategicTerm: Term, StrategicCatalogItem: Unit, StrategicActionPlan: Plan,
    StrategicActionItem: Item, StrategicAnnualProjectionJob: Job, StrategicAnnualCarryForward: Receipt } = models;
  const ped = await Ped.create({ code: `QUEUE-${suffix}`, name: 'Queue transaction test',
    starts_on: '2022-01-01', ends_on: '2029-12-31', status: 'active' }, { transaction });
  const terms = await Term.bulkCreate([2026, 2027, 2028].map(year => ({ strategic_plan_id: ped.id, year, name: `Queue ${year}`,
    starts_on: `${year}-01-01`, ends_on: `${year}-12-31`, status: 'planned' })), { transaction });
  const unit = await Unit.create({ strategic_plan_id: ped.id, catalog_type: 'organizational_unit', code: 'R995', name: 'Queue dependency' }, { transaction });
  const source = await Plan.create({ term_id: terms[0].id, catalog_item_id: unit.id, code: `Q26-${suffix}`, title: 'Origin', status: 'active',
    responsible_user_id: userId, created_by: userId, metadata: { form_schema: { fields: [] } } }, { transaction });
  const target = await Plan.create({ term_id: terms[1].id, catalog_item_id: unit.id, code: `Q27-${suffix}`, title: 'Destination', status: 'convocation',
    responsible_user_id: userId, created_by: userId, metadata: { form_schema: { fields: [{ key: 'macroactividad', label: 'Macroactividad', data_type: 'text' }] } } }, { transaction });
  let clock = new Date('2026-12-31T23:59:00-05:00');
  const facade = { literal: sequelize.literal.bind(sequelize), query: (...args) => sequelize.query(...args),
    transaction: work => sequelize.transaction({ transaction }, work) };
  const wrap = row => {
    if (!row) return row;
    return new Proxy(row, { get(object, key) {
      if (key === 'update') return (patch, options = {}) => object.update(patch, { ...options, transaction: options.transaction || transaction });
      const value = Reflect.get(object, key);
      return typeof value === 'function' ? value.bind(object) : value;
    } });
  };
  const jobModel = {
    findOrCreate: options => Job.findOrCreate(options),
    findOne: async options => wrap(await Job.findOne({ ...options, transaction: options.transaction || transaction })),
    findByPk: async (id, options = {}) => wrap(await Job.findByPk(id, { ...options, transaction: options.transaction || transaction })),
    findAll: options => Job.findAll({ ...options, transaction: options.transaction || transaction }),
    count: options => Job.count({ ...options, transaction: options.transaction || transaction })
  };
  const service = makeService();
  const apply = (event, options = {}) => service.syncPlan(event.source_plan_id, { ...options, year: event.source_year, event });
  const queue = createAnnualQueue({ models: { ...models, StrategicAnnualProjectionJob: jobModel }, sequelize: facade, apply, now: () => clock });
  const item = await Item.create({ action_plan_id: source.id, code: 'ACT-snapshot', activity: 'Same title across revisions',
    indicator: 'Report', target: '10', starts_on: '2026-01-01', ends_on: '2026-12-31', created_by: userId,
    custom_values: { macroactividad: 'A-001 Actividad marco' } }, { transaction });
  // Existing receipts from the prior version must remain authoritative when
  // enabling the durable queue, including historical schema aliases.
  assert.equal((await service.syncPlan(source.id, { year: 2026 })).createdItems, 1);
  await queue.captureItem(item, { transaction });
  for (const target of ['20', '30', '40', '50', '60']) {
    await item.update({ target, version: Number(item.version) + 1 }, { transaction });
    await queue.captureItem(item, { transaction });
  }
  const jobs = await Job.findAll({ where: { source_plan_id: source.id, source_item_id: item.id }, order: [['created_at', 'ASC']], transaction });
  assert.equal(jobs.length, 6);
  assert.deepEqual(jobs.map(row => row.snapshot.target).sort(), ['10', '20', '30', '40', '50', '60']);
  assert.ok(jobs.every(row => row.source_year === 2026 && row.target_year === 2027));
  assert.ok(jobs.every(row => row.snapshot.custom_values.macroactividad === 'A-001 Actividad marco'));
  clock = new Date('2027-01-01T00:01:00-05:00');
  assert.equal(await queue.process({ planId: source.id, limit: 1 }), 1); // Durable empty-plan header.
  assert.equal(await queue.process({ planId: source.id, limit: 3 }), 3);
  const copies = await Item.findAll({ where: { action_plan_id: target.id }, transaction });
  assert.deepEqual(copies.map(row => row.target).sort(), ['10', '20', '30']);
  assert.equal(await Plan.count({ where: { term_id: terms[2].id }, transaction }), 0);
  const first = copies.find(row => row.target === '10');
  const badges = require('./annualOriginBadgeService').createAnnualOriginBadgeService({ Receipt,
    Review: models.StrategicAnnualOriginReview, Plan, Term, Version: models.StrategicActionItemVersion });
  const badgePlan = { id: target.id, items: copies };
  await badges.attach(badgePlan, { transaction });
  assert.equal(first.getDataValue('annual_origin_badge').source_year, 2026);
  await first.update({ custom_values: { ...first.custom_values,
    monitoring_indicators: { S1: { principal: 50 } }, official_observations: { S1: 'Solo seguimiento' } } }, { transaction });
  await badges.attach(badgePlan, { transaction });
  assert.equal(first.getDataValue('annual_origin_badge').source_year, 2026);
  await first.update({ target: '11' }, { transaction });
  await badges.attach(badgePlan, { transaction });
  assert.equal(first.getDataValue('annual_origin_badge'), null);
  await first.update({ target: '10' }, { transaction });
  await badges.attach(badgePlan, { transaction });
  assert.equal(first.getDataValue('annual_origin_badge'), null);
  const siblings = copies.filter(row => row.id !== first.id);
  assert.equal(await canEditAnnualRevision({ item: first, candidates: siblings, values: { ...first.toJSON(), target: '11' },
    plan: target, Receipt, transaction }), true);
  assert.equal(await canEditAnnualRevision({ item: first, candidates: siblings, values: { ...first.toJSON(), target: '20' },
    plan: target, Receipt, transaction }), false);
  assert.equal(await canEditAnnualRevision({ item: { id: require('crypto').randomUUID() }, candidates: siblings, values: first.toJSON(),
    plan: target, Receipt, transaction }), false);
  const prepare = require('./strategicPlanningDomainService').prepareActionItemValues;
  const edit = { req: { user: { id: userId, role: 'administrador' } }, actionPlan: target, item: first, transaction };
  assert.equal((await prepare({ ...edit, payload: { ...first.toJSON(), target: '11' } })).target, '11');
  await assert.rejects(prepare({ ...edit, payload: { ...first.toJSON(), target: '20' } }), /duplicad/i);

  await target.update({ status: 'active' }, { transaction });
  await queue.process({ planId: source.id, limit: 1 });
  const reviewJob = await Job.findOne({ where: { source_plan_id: source.id, status: 'pending_review' }, transaction });
  assert.equal(reviewJob.snapshot.target, '40');
  assert.equal(await Item.count({ where: { action_plan_id: target.id }, transaction }), 3);
  const admin = { id: userId, role: 'administrador' };
  const reviewer = { id: userId, role: 'planeacion_efectividad' };
  await assert.rejects(queue.list({ actor: { role: 'consulta' }, pedId: ped.id }), error => error.statusCode === 403);
  const visible = await queue.list({ actor: admin, pedId: ped.id });
  assert.equal(visible.rows[0].id, reviewJob.id);
  assert.equal(visible.rows[0].projection.starts_on, '2027-01-01');
  await assert.rejects(queue.review({ actor: admin, id: reviewJob.id, decision: 'approve' }), error => error.statusCode === 403);
  await queue.review({ actor: reviewer, id: reviewJob.id, decision: 'approve' });
  const approvedCopy = await Item.findOne({ where: { action_plan_id: target.id, target: '40' }, transaction });
  assert.ok(approvedCopy);
  assert.equal(approvedCopy.custom_values.leader_review_status, 'pending');
  assert.equal(approvedCopy.current_progress, null);
  await assert.rejects(queue.review({ actor: reviewer, id: reviewJob.id, decision: 'approve' }), error => error.statusCode === 409);

  const failing = createAnnualQueue({ models: { ...models, StrategicAnnualProjectionJob: jobModel }, sequelize: facade, now: () => clock,
    apply: async () => { const error = new Error('test private database detail'); error.name = 'SequelizeDatabaseError'; throw error; } });
  await failing.process({ planId: source.id, limit: 1 });
  const retry = await Job.findOne({ where: { source_plan_id: source.id, status: 'retrying' }, transaction });
  assert.ok(retry && !retry.last_error.includes('private'));
  assert.ok((await queue.list({ actor: admin, pedId: ped.id })).rows.some(row => row.id === retry.id));
  const interrupted = await Job.findOne({ where: { source_plan_id: source.id, status: 'queued' }, transaction });
  await interrupted.update({ status: 'processing', leased_until: new Date(clock.getTime() - 1000) }, { transaction });
  await queue.process({ planId: source.id, limit: 1 });
  await interrupted.reload({ transaction });
  assert.equal(interrupted.status, 'pending_review');
  await queue.review({ actor: reviewer, id: interrupted.id, decision: 'reject' });
  clock = new Date(clock.getTime() + 60000);
  await queue.process({ planId: source.id });
  await retry.reload({ transaction });
  assert.equal(retry.status, 'pending_review');
  await queue.review({ actor: reviewer, id: retry.id, decision: 'reject' });
  assert.equal((await queue.list({ actor: admin, pedId: ped.id })).total, 0);
  assert.equal(await Item.count({ where: { action_plan_id: target.id }, transaction }), 4);
  clock = new Date('2026-12-31T23:59:00-05:00');
  await queue.captureItem(item, { transaction });
  assert.equal(await Job.count({ where: { source_plan_id: source.id, source_item_id: item.id }, transaction }), 6);
  await item.reload({ transaction });
  assert.equal(item.target, '60');
};
