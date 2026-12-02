const test = require('node:test');
const assert = require('node:assert/strict');

test('approval waits for the correct plan workbook and reports a pending sync without undoing approval', async t => {
  const models = require('../models');
  const review = require('../services/actionItemChangeService');
  const repository = require('../services/actionPlanRepositoryDriveService');
  const drive = require('../services/strategicPlanningDriveService');
  const original = [models.StrategicActionPlan.findByPk, review.getActionItemChangeService, repository.syncSinglePlanOfficialWorkbook, drive.enqueueActionRepositorySync, drive.ensureActivityFoldersInDrive];
  let fail = false;
  const calls = [];
  models.StrategicActionPlan.findByPk = async id => ({ id, term_id: 'term' });
  review.getActionItemChangeService = () => ({ approve: async args => { assert.equal(args.planId, 'own-plan'); calls.push('approved'); return { item: { id: 'own-item' }, pending_approval: false }; } });
  repository.syncSinglePlanOfficialWorkbook = async id => { assert.equal(id, 'own-plan'); calls.push('workbook'); if (fail) throw Error('Simulated Drive failure'); return { synchronized: true, version: 2 }; };
  drive.enqueueActionRepositorySync = async () => {};
  drive.ensureActivityFoldersInDrive = async () => {};
  t.after(() => { [models.StrategicActionPlan.findByPk, review.getActionItemChangeService, repository.syncSinglePlanOfficialWorkbook, drive.enqueueActionRepositorySync, drive.ensureActivityFoldersInDrive] = original; });
  const { approveActionItemChange } = require('./strategicPlanningController');
  const run = async () => {
    const res = { code: 200, status(value) { this.code = value; return this; }, json(body) { calls.push('response'); this.body = body; } };
    await approveActionItemChange({ params: { id: 'own-plan', itemId: 'own-item', requestId: 'proposal' }, body: { expected_revision: 1 }, user: { id: 1, role: 'planeacion_efectividad' } }, res);
    return res;
  };
  const first = await run();
  assert.deepEqual(calls, ['approved', 'workbook', 'response']);
  assert.equal(first.body.data.workbook_sync.version, 2);
  fail = true;
  const second = await run();
  assert.equal(second.code, 200);
  assert.equal(second.body.data.pending_approval, false);
  assert.equal(second.body.data.workbook_sync.synchronized, false);
});
