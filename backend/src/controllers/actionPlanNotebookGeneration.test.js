const test = require('node:test');
const assert = require('node:assert/strict');

test('minute generation reads only the requested notebook, leaves missing notes blank and keeps concertation activity-based', async () => {
  const models = require('../models');
  const notebooks = require('../services/actionPlanNotebookService');
  const controller = require('./strategicPlanningController');
  const original = [models.StrategicActionPlan.findByPk, models.StrategicMonitoringPeriod.findAll, models.StrategicAuditEvent.create, notebooks.planNotebook, process.env.OPENAI_API_KEY];
  delete process.env.OPENAI_API_KEY;
  models.StrategicActionPlan.findByPk = async id => ({ id, title: 'Plan A', term_id: 'term', term: { year: 2026 }, items: [{ code: '2026-A-001', activity: 'Actividad del plan A', monitoringResults: [] }] });
  models.StrategicMonitoringPeriod.findAll = async () => [{ id: 's1', code: 'S1', position: 1 }, { id: 's2', code: 'S2', position: 2 }];
  models.StrategicAuditEvent.create = async () => ({});
  let reads = 0;
  let text = '1. Notas guardadas del plan A';
  notebooks.planNotebook = async ({ id, user }) => { assert.equal(id, 'plan-A'); assert.equal(user.role, 'planeacion_efectividad'); reads++; return { text, revision: 3 }; };
  const invoke = type => new Promise(resolve => {
    let status = 200;
    controller.generateMinuteSummary({ params: { id: 'plan-A' }, user: { id: 1, role: 'planeacion_efectividad' }, headers: {}, body: { type, notes: 'Notas inyectadas de OTRO PLAN' } }, {
      status(code) { status = code; return this; }, json(body) { resolve({ status, ...body }); }
    });
  });
  try {
    for (const type of ['monitoring_s1', 'monitoring_s2']) {
      const response = await invoke(type);
      assert.equal(response.success, true);
      assert.match(response.data.conclusions, /Notas guardadas del plan A/);
      assert.doesNotMatch(response.data.conclusions, /OTRO PLAN/);
    }
    text = '';
    for (const type of ['monitoring_s1', 'monitoring_s2']) {
      const response = await invoke(type);
      assert.equal(response.success, true);
      assert.equal(response.data.conclusions, '');
      assert.equal(response.data.conclusions_source, 'no_notes');
      assert(response.data.objective);
      assert(response.data.development);
    }
    const count = reads;
    const concertation = await invoke('formulation');
    assert.equal(concertation.success, true);
    assert.equal(reads, count);
    assert.equal(concertation.data.conclusions_source, undefined);
  } finally {
    [models.StrategicActionPlan.findByPk, models.StrategicMonitoringPeriod.findAll, models.StrategicAuditEvent.create, notebooks.planNotebook] = original;
    if (original[4] === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = original[4];
  }
});
