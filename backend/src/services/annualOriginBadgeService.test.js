const test = require('node:test');
const assert = require('node:assert/strict');
const { createAnnualOriginBadgeService } = require('./annualOriginBadgeService');

test('annual labels are read-only, scoped to the destination and disappear permanently after a formulation edit', async () => {
  const reviewed = new Set();
  const receipts = [{ target_plan_id: 'destination', target_item_id: 'copy', source_plan_id: 'source', automatic_copy: true }];
  const tx = {};
  const service = createAnnualOriginBadgeService({
    Receipt: { findAll: async ({ where }) => receipts.filter(row => row.target_plan_id === where.target_plan_id),
      findOne: async ({ where }) => receipts.find(row => row.target_plan_id === where.target_plan_id && row.target_item_id === where.target_item_id) },
    Review: { findAll: async () => [...reviewed].map(target_item_id => ({ target_item_id })),
      findOrCreate: async options => { assert.equal(options.transaction, tx); reviewed.add(options.where.target_item_id); } },
    Plan: { findByPk: async () => ({ metadata: { form_schema: { fields: [] } } }), findAll: async () => [{ id: 'source', term_id: '2026' }] },
    Term: { findAll: async () => [{ id: '2026', year: 2026 }] }, Version: { findAll: async () => [] }
  });
  const item = { id: 'copy', action_plan_id: 'destination', activity: 'Original', indicator: 'Informe', target: '100%', version: 1, custom_values: {} };
  const plan = { id: 'destination', items: [item, { id: 'manual', version: 1 }] };
  await service.attach(plan);
  assert.deepEqual(item.annual_origin_badge, { source_year: 2026 });
  assert.equal(plan.items[1].annual_origin_badge, undefined);
  await service.recordEdit({ ...item, _previousDataValues: { ...item }, current_progress: 50,
    custom_values: { monitoring_indicators: { S1: 50 }, official_observations: { S1: 'Observación' } } }, { transaction: tx });
  assert.equal(reviewed.size, 0);
  await service.recordEdit({ ...item, activity: 'Texto modificado', _previousDataValues: { ...item }, updated_by: 7 }, { transaction: tx });
  assert.equal(reviewed.size, 1);
  await service.attach(plan);
  assert.equal(item.annual_origin_badge, undefined);
  // Returning to the initial text must not restore a dismissed label.
  item.activity = 'Original';
  await service.attach(plan);
  assert.equal(item.annual_origin_badge, undefined);
  const other = { id: 'other-plan', items: [{ id: 'copy', version: 1 }] };
  await service.attach(other);
  assert.equal(other.items[0].annual_origin_badge, undefined);
});

test('historical manual edits hide the label, while automatic migrations retain their origin year', async () => {
  const service = createAnnualOriginBadgeService({
    Receipt: { findAll: async () => [
      { target_item_id: 'manual-edit', source_plan_id: 'source' }, { target_item_id: 'automatic-edit', source_plan_id: 'source' }
    ] }, Review: { findAll: async () => [] },
    Plan: { findAll: async () => [{ id: 'source', term_id: '2027' }] }, Term: { findAll: async () => [{ id: '2027', year: 2027 }] },
    Version: { findAll: async () => [{ action_item_id: 'manual-edit', justification: 'Actualización del líder' },
      { action_item_id: 'automatic-edit', justification: 'Actualización automática desde la vigencia anterior.' }] }
  });
  const plan = { id: '2028', items: [{ id: 'manual-edit', version: 2 }, { id: 'automatic-edit', version: 2 }] };
  await service.attach(plan);
  assert.equal(plan.items[0].annual_origin_badge, undefined);
  assert.deepEqual(plan.items[1].annual_origin_badge, { source_year: 2027 });
});
