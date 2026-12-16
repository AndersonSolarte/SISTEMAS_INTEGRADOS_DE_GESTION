const test = require('node:test');
const assert = require('node:assert/strict');
const { sequelize } = require('../config/database');
const { StrategicActionPlan: Plan, StrategicActionPlanNotebook: Notebook } = require('../models');
const { planNotebook } = require('./actionPlanNotebookService');

test('notebooks are plan-scoped, revision-controlled, and available only to admin and effectiveness planning', async () => {
  const original = [sequelize.transaction, Plan.findByPk, Notebook.findByPk, Notebook.create];
  const rows = new Map();
  const transaction = { LOCK: { UPDATE: 'UPDATE' } };
  let reads = 0;
  sequelize.transaction = async work => work(transaction);
  Plan.findByPk = async (id, options) => { reads++; if (id === 'missing') return null; if (id === 'deleted') return { id, deleted_at: new Date() }; assert.equal(options.transaction, transaction); return { id }; };
  Notebook.findByPk = async id => rows.get(id);
  Notebook.create = async values => {
    const row = { ...values, updatedAt: new Date(), async update(patch) { Object.assign(this, patch); return this; } };
    rows.set(values.action_plan_id, row); return row;
  };
  const admin = { id: 1, role: 'administrador' };
  const planning = { id: 2, role: 'planeacion_efectividad' };
  try {
    for (const role of ['consulta', 'planeacion_estrategica', 'autoevaluacion', undefined]) {
      await assert.rejects(planNotebook({ id: 'A', user: { id: 3, role } }), error => error.statusCode === 403);
      await assert.rejects(planNotebook({ id: 'A', user: { id: 3, role }, update: { text: 'No permitido', revision: 0 } }), error => error.statusCode === 403);
    }
    assert.equal(reads, 0);
    assert.deepEqual(await planNotebook({ id: 'A', user: admin }), { action_plan_id: 'A', text: '', revision: 0, updated_at: null });
    await planNotebook({ id: 'A', user: admin, update: { text: 'Notas del plan A', revision: 0, action_plan_id: 'B' } });
    assert.equal((await planNotebook({ id: 'B', user: planning })).text, '');
    await planNotebook({ id: 'B', user: planning, update: { text: 'Notas del plan B', revision: 0 } });
    assert.equal((await planNotebook({ id: 'A', user: planning })).text, 'Notas del plan A');
    await planNotebook({ id: 'A', user: planning, update: { text: 'Actualizado por Planeación', revision: 1 } });
    await assert.rejects(planNotebook({ id: 'A', user: admin, update: { text: 'Versión antigua', revision: 1 } }), error => error.statusCode === 409);
    assert.equal(rows.get('A').text, 'Actualizado por Planeación');
    assert.equal(rows.get('B').text, 'Notas del plan B');
    assert.equal(rows.get('A').updated_by, 2);
    assert.equal((await planNotebook({ id: 'A', user: admin, update: { text: '', revision: 2 } })).revision, 3);
    await assert.rejects(planNotebook({ id: 'A', user: admin, update: { text: 'x'.repeat(50001), revision: 3 } }), error => error.statusCode === 422);
    await assert.rejects(planNotebook({ id: 'A', user: admin, update: { text: 'Texto', revision: -1 } }), error => error.statusCode === 422);
    for (const id of ['missing', 'deleted']) await assert.rejects(planNotebook({ id, user: admin }), error => error.statusCode === 404);
    await planNotebook({ id: 'A', user: admin, update: { text: 'Notas', commitments: 'Compromiso', conclusions: 'Conclusión', revision: 3 } });
    assert.equal((await planNotebook({ id: 'A', user: planning })).text, 'Notas\n\nCompromiso\n\nConclusión');
    // Simulate content saved by the previous three-field notebook.
    Object.assign(rows.get('A'), { text: 'Notas', commitments: 'Compromiso', conclusions: 'Conclusión' });
    const combined = await planNotebook({ id: 'A', user: planning });
    assert.equal(combined.text, 'Notas\n\nCompromiso\n\nConclusión');
    assert.equal(rows.get('A').commitments, 'Compromiso');
    await planNotebook({ id: 'A', user: admin, update: { text: combined.text, revision: 4 } });
    assert.equal(rows.get('A').conclusions, '');
    assert.equal((await planNotebook({ id: 'A', user: planning })).text, combined.text);
    await planNotebook({ id: 'A', user: planning, update: { text: '', commitments: '', conclusions: '', revision: 5 } });
    assert.equal(rows.get('A').text + rows.get('A').commitments + rows.get('A').conclusions, '');
    await assert.rejects(planNotebook({ id: 'A', user: admin, update: { text: 'a'.repeat(25001), commitments: 'b'.repeat(25000), conclusions: '', revision: 6 } }), error => error.statusCode === 422);
  } finally { [sequelize.transaction, Plan.findByPk, Notebook.findByPk, Notebook.create] = original; }
});
