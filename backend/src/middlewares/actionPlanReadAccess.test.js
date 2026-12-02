const test = require('node:test');
const assert = require('node:assert/strict');
const { createActionPlanReadAccess } = require('./actionPlanReadAccess');

async function check({ actor = { id: 7, role: 'consulta' }, status = 'active', owner = 7, responsibility = false, executive = false, deleted = false } = {}) {
  let nextCalled = false;
  const models = {
    StrategicActionPlan: { findByPk: async () => ({ id: 'plan', responsible_user_id: owner, responsibility_id: 'assignment', status, deleted_at: deleted ? new Date() : null }) },
    UserModulePermission: { findOne: async options => { assert.equal(options.where.user_id, actor.id); assert.equal(options.where.can_view, true); return executive ? { id: 1 } : null; } },
    StrategicResponsibility: { findOne: async options => { assert.equal(options.where.user_id, actor.id); assert.equal(options.where.status, 'active'); return responsibility ? { id: 'assignment' } : null; } }
  };
  const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  await createActionPlanReadAccess(models)({ user: actor, params: { id: 'plan' } }, res, error => { if (error) throw error; nextCalled = true; });
  return { res, nextCalled };
}

test('guessing another plan id does not reach the detail or export controller', async () => {
  const { res, nextCalled } = await check({ owner: 99 });
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
  assert.equal(res.body.data, undefined);
});
test('leader can read only published/signing stages of the assigned plan', async () => {
  for (const status of ['owner_validation', 'active', 'monitoring', 'closed']) assert.equal((await check({ status })).nextCalled, true);
  for (const status of ['formulation', 'technical_review', 'preliminary_minutes']) assert.equal((await check({ status })).res.statusCode, 403);
});
test('current active assignment preserves access to the correct plan', async () => {
  assert.equal((await check({ owner: 99, responsibility: true })).nextCalled, true);
});
test('planning roles retain their global work access', async () => {
  for (const role of ['administrador', 'planeacion_efectividad', 'planeacion_estrategica']) {
    assert.equal((await check({ actor: { id: 7, role }, owner: 99, status: 'formulation' })).nextCalled, true);
  }
});
test('explicit executive permission is respected', async () => {
  assert.equal((await check({ owner: 99, executive: true })).nextCalled, true);
});
test('unauthenticated users and deleted plans return no data', async () => {
  assert.equal((await check({ actor: null })).res.statusCode, 401);
  assert.equal((await check({ deleted: true })).res.statusCode, 404);
});
