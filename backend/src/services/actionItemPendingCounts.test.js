const test = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');
const { attachPendingChangeCounts } = require('./actionItemPendingCounts');

test('pending counts remain scoped to listed plans and restricted to review roles', async () => {
  let calls = 0;
  const Change = { count: async options => {
    calls++;
    assert.equal(options.where.status, 'pending');
    assert.deepEqual(options.where.action_plan_id[Op.in], ['a', 'b']);
    return [{ action_plan_id: 'a', count: '2' }];
  } };
  const plans = [{ id: 'a' }, { id: 'b' }];
  const result = await attachPendingChangeCounts(plans, { role: 'planeacion_efectividad' }, Change);
  assert.deepEqual(result.map(plan => plan.pending_activity_changes), [2, 0]);
  assert.equal(plans[0].pending_activity_changes, undefined);
  assert.equal(await attachPendingChangeCounts(plans, { role: 'consulta' }, Change), plans);
  assert.equal(calls, 1);
});
