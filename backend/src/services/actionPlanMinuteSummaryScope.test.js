const { test } = require('node:test');
const assert = require('node:assert/strict');
const { StrategicActionPlan, StrategicMonitoringPeriod, StrategicAuditEvent } = require('../models');
const controller = require('../controllers/strategicPlanningController');

test('summary endpoint reads only the selected plan and annual cut; client observations cannot override stored records', async () => {
  const originals = [StrategicActionPlan.findByPk, StrategicMonitoringPeriod.findAll, StrategicAuditEvent.create];
  const originalKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const queries = [];
  StrategicActionPlan.findByPk = async (id, options) => {
    queries.push({ id, options });
    return { id, term_id: 'term-2028', title: 'Plan seleccionado 2028-R14', term: { year: 2028 },
      organizationalUnit: { name: 'Idiomas' },
      items: [{ code: '2028-R14-001', activity: 'Actividad propia', monitoringResults: [
        { monitoring_period_id: 's1', physical_progress: 10, observations: 'Corte uno almacenado' },
        { monitoring_period_id: 's2', physical_progress: 70, observations: 'Corte dos almacenado' }
      ] }] };
  };
  StrategicMonitoringPeriod.findAll = async (options) => {
    assert.equal(options.where.term_id, 'term-2028');
    return [{ id: 's1', code: 'S1' }, { id: 's2', code: 'S2' }];
  };
  StrategicAuditEvent.create = async () => ({});
  try {
    let response;
    await controller.generateMinuteSummary({ params: { id: 'plan-solicitado' }, body: { type: 'monitoring_s2', observations: 'Texto ajeno suministrado por cliente', monitoring_period_id: 'otro-plan' }, user: { id: 1 }, headers: {} }, { json(value) { response = value; } });
    assert.equal(queries.length, 1);
    assert.equal(queries[0].id, 'plan-solicitado');
    assert.deepEqual(queries[0].options.include.find((entry) => entry.as === 'items').where, { deleted_at: null });
    assert.equal(response.success, true);
    assert.match(response.data.objective, /2028-R14/);
    assert.match(response.data.development, /Corte dos almacenado/);
    assert.doesNotMatch(response.data.development, /Corte uno|Texto ajeno|otro-plan/);
    assert.equal(response.data.monitoring_period_id, 's2');
    assert.match(response.data.development, /Avance S1:<\/strong> 10%/);
    assert.match(response.data.development, /Avance S2:<\/strong> 70%/);
    assert.match(response.data.development, /Cumplimiento acumulado \(S1 \+ S2\):<\/strong> 80%/);
  } finally {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = originalKey;
    [StrategicActionPlan.findByPk, StrategicMonitoringPeriod.findAll, StrategicAuditEvent.create] = originals;
  }
});
