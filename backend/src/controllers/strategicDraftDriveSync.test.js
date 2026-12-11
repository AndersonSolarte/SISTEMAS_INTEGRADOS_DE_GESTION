const test = require('node:test');
const assert = require('node:assert/strict');

test('collaborative draft changes enqueue their exact minute only after commit, preserving signature restrictions', async t => {
  const models = require('../models');
  const { sequelize } = require('../config/database');
  const planning = require('./strategicPlanningController');
  const drive = require('../services/strategicPlanningDriveService');
  const original = [sequelize.transaction, models.StrategicMeeting.findByPk, models.StrategicMinuteVersion.findOne,
    models.StrategicAuditEvent.create, planning.minutePayload, drive.requestMinuteDriveSync];
  const events = [];
  const meeting = { id: 'meeting', status: 'draft', actionPlan: { id: 'own-plan' }, participants: [], minuteVersions: [],
    updated_at: '2026-12-11T10:00:00Z', async update(patch) { Object.assign(this, patch); }, toJSON() { return { id: this.id }; } };
  const minute = { id: 'own-minute', status: 'draft', content: {}, async update(patch) { Object.assign(this, patch); } };
  sequelize.transaction = async work => { const result = await work({ LOCK: { UPDATE: true } }); events.push('committed'); return result; };
  models.StrategicMeeting.findByPk = async () => meeting;
  models.StrategicMinuteVersion.findOne = async () => minute;
  models.StrategicAuditEvent.create = async () => {};
  planning.minutePayload = async row => ({ desarrollo: row.development });
  drive.requestMinuteDriveSync = async (id, actor) => {
    assert.equal(id, 'own-minute'); assert.equal(actor, 12);
    assert.equal(events.at(-1), 'committed'); events.push('queued');
  };
  t.after(() => { [sequelize.transaction, models.StrategicMeeting.findByPk, models.StrategicMinuteVersion.findOne,
    models.StrategicAuditEvent.create, planning.minutePayload, drive.requestMinuteDriveSync] = original; });
  const controller = require('./strategicDraftController');
  const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; } });
  const req = { params: { id: 'meeting' }, user: { id: 12, role: 'planeacion_efectividad' },
    body: { expected_updated_at: meeting.updated_at, changes: { development: 'Actualización del acta compartida' } } };
  const first = response(); await controller.update(req, first);
  assert.equal(first.code, 200);
  assert.equal(first.body.data.drive_sync.queued, true);
  assert.equal(minute.content.desarrollo, 'Actualización del acta compartida');
  assert.deepEqual(events, ['committed', 'queued']);
  meeting.status = 'signing'; events.length = 0;
  const locked = response(); await controller.update(req, locked);
  assert.equal(locked.code, 409);
  assert.deepEqual(events, []);
});
