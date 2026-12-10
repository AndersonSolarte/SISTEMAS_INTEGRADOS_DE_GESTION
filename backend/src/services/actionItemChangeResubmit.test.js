const test = require('node:test');
const assert = require('node:assert/strict');
const { createActionItemChangeService } = require('./actionItemChangeService');
const policy = require('./actionItemChangePolicy');

function fixture() {
  const official = { id: 'item', action_plan_id: 'plan', code: '2026-R74-001', activity: 'Texto oficial', version: 1, custom_values: {} };
  const base = policy.snapshot(official);
  const pending = { id: 'proposal', action_plan_id: 'plan', action_item_id: 'item', status: 'pending', base_version: 1, revision: 2,
    base_snapshot: base, proposed_snapshot: { ...base, activity: 'Propuesta guardada' }, history: [], changes: [] };
  const calls = { prepare: 0, update: 0, notification: 0, audit: 0, email: 0 };
  pending.update = async data => { calls.update++; Object.assign(pending, data); };
  const service = createActionItemChangeService({
    sequelize: { transaction: work => work({ LOCK: { UPDATE: true } }) },
    models: {
      StrategicActionPlan: { findByPk: async () => ({ id: 'plan', code: '2026-R74', term_id: 'term', metadata: {} }) },
      StrategicActionItem: { findByPk: async () => official },
      StrategicTerm: { findByPk: async () => ({ year: 2026 }) },
      StrategicActionItemChange: { findOne: async () => pending },
      User: { findAll: async () => [{ id: 'planning' }] },
      StrategicNotification: { create: async () => { calls.notification++; } }
    },
    prepare: async ({ payload }) => { calls.prepare++; return payload; },
    audit: async () => { calls.audit++; },
    sendMail: async () => { calls.email++; return { success: true }; },
    render: () => '', escape: value => String(value)
  });
  const submit = payload => service.submit({ req: { user: { id: 'admin', role: 'administrador' } }, planId: 'plan', itemId: 'item',
    payload: { expected_proposal_revision: pending.revision, expected_item_version: 1, ...payload } });
  return { official, pending, calls, submit };
}

test('saving an already stored proposal succeeds without changing revision, notifying or publishing', async () => {
  const f = fixture();
  const result = await f.submit({ activity: 'Propuesta guardada' });
  assert.equal(result.unchanged, true);
  assert.equal(result.pending_approval, true);
  assert.equal(result.request.revision, 2);
  assert.deepEqual(f.calls, { prepare: 0, update: 0, notification: 0, audit: 0, email: 0 });
  assert.equal(f.official.activity, 'Texto oficial');
});

test('replacing the proposal text persists the replacement and another save does not bring back the previous text', async () => {
  const f = fixture();
  const result = await f.submit({ activity: 'Texto corregido, con observaciones nuevas.' });
  assert.equal(result.request.proposed_snapshot.activity, 'Texto corregido, con observaciones nuevas.');
  assert.equal(f.pending.revision, 3);
  assert.equal(f.calls.email, 1);
  const repeated = await f.submit({ activity: 'Texto corregido, con observaciones nuevas.' });
  assert.equal(repeated.unchanged, true);
  assert.equal(repeated.request.proposed_snapshot.activity, 'Texto corregido, con observaciones nuevas.');
  assert.equal(f.calls.email, 1);
  assert.equal(f.official.activity, 'Texto oficial');
});

test('unchanged resubmissions still reject a stale proposal revision or official version', async () => {
  const f = fixture();
  await assert.rejects(f.submit({ activity: 'Propuesta guardada', expected_proposal_revision: 1 }), { statusCode: 409 });
  await assert.rejects(f.submit({ activity: 'Propuesta guardada', expected_item_version: 0 }), { statusCode: 409 });
  assert.equal(f.calls.email, 0);
});
