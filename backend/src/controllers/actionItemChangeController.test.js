const test = require('node:test');
const assert = require('node:assert/strict');

test('activity edit API stages administrator edits and planner revisions without publishing or syncing', async t => {
  const models = require('../models');
  const domain = require('../services/strategicPlanningDomainService');
  const review = require('../services/actionItemChangeService');
  const drive = require('../services/strategicPlanningDriveService');
  const workbook = require('../services/actionPlanRepositoryDriveService');
  const saved = [models.StrategicActionItem.findByPk, models.StrategicActionPlan.findByPk, models.StrategicActionItemChange.findOne,
    domain.saveActionItem, review.getActionItemChangeService, drive.ensureActivityFoldersInDrive, drive.enqueueActionRepositorySync, workbook.syncSinglePlanOfficialWorkbook];
  const calls = [];
  let pending = false;
  const item = { id: 'item', action_plan_id: 'plan', activity: 'Official' };
  models.StrategicActionItem.findByPk = async () => item;
  models.StrategicActionPlan.findByPk = async () => ({ id: 'plan', metadata: { form_schema: {} } });
  models.StrategicActionItemChange.findOne = async () => pending ? { id: 'review', revision: 1 } : null;
  domain.saveActionItem = async () => { throw new Error('Must not publish pending changes'); };
  const noSync = async () => { throw new Error('Must not synchronize pending changes'); };
  drive.ensureActivityFoldersInDrive = noSync;
  drive.enqueueActionRepositorySync = noSync;
  workbook.syncSinglePlanOfficialWorkbook = noSync;
  review.getActionItemChangeService = () => ({ submit: async args => { calls.push(args); return { pending_approval: true, item, request: { id: 'review' } }; } });
  t.after(() => {
    [models.StrategicActionItem.findByPk, models.StrategicActionPlan.findByPk, models.StrategicActionItemChange.findOne,
      domain.saveActionItem, review.getActionItemChangeService, drive.ensureActivityFoldersInDrive, drive.enqueueActionRepositorySync, workbook.syncSinglePlanOfficialWorkbook] = saved;
  });
  const { updateActionItem } = require('./strategicPlanningController');
  for (const role of ['administrador', 'planeacion_efectividad']) {
    const res = { statusCode: 200, status(value) { this.statusCode = value; return this; }, json(value) { this.body = value; } };
    await updateActionItem({ params: { id: 'plan', itemId: 'item' }, user: { id: 1, role }, body: { activity: 'Proposed' } }, res);
    assert.equal(res.statusCode, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.pending_approval, true);
    assert.equal(item.activity, 'Official');
    pending = true;
  }
  assert.equal(calls.length, 2);
  assert.equal(calls[0].planId, 'plan');
  assert.equal(calls[1].itemId, 'item');
});
