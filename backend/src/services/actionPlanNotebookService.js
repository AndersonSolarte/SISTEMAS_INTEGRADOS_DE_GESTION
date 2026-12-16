const { sequelize } = require('../config/database');
const { StrategicActionPlan, StrategicActionPlanNotebook } = require('../models');
const { notebookText } = require('./actionPlanNotebookText');

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const canUseNotebook = user => ['administrador', 'planeacion_efectividad'].includes(user?.role);
const serialize = (id, row) => ({ action_plan_id: id, text: notebookText(row), revision: row?.revision || 0,
  updated_at: row?.updatedAt || row?.updated_at || null });

async function planNotebook({ id, user, update }) {
  if (!canUseNotebook(user)) throw fail('El bloc de notas está disponible únicamente para Administrador y Planeación y Efectividad.', 403);
  if (update !== undefined && (typeof update.text !== 'string' || ['commitments', 'conclusions'].some(key => Object.hasOwn(update, key) && typeof update[key] !== 'string') || !Number.isSafeInteger(update.revision) || update.revision < 0)) {
    throw fail('Ingrese un texto de hasta 50.000 caracteres y una revisión válida.', 422);
  }
  return sequelize.transaction(async transaction => {
    const plan = await StrategicActionPlan.findByPk(id, { transaction, ...(update !== undefined ? { lock: transaction.LOCK.UPDATE } : {}) });
    if (!plan || plan.deleted_at) throw fail('Plan de Acción no encontrado.', 404);
    const notebook = await StrategicActionPlanNotebook.findByPk(plan.id, { transaction });
    if (update === undefined) return serialize(plan.id, notebook);
    if (update.revision !== (notebook?.revision || 0)) throw fail('Otra persona actualizó estas notas. Copie sus anotaciones y recargue la versión guardada antes de continuar.', 409);
    const content = { text: notebookText(update), commitments: '', conclusions: '' };
    if (content.text.length > 50000) throw fail('El bloc admite hasta 50.000 caracteres.', 422);
    if (notebook && Object.keys(content).every(key => (notebook[key] || '') === content[key])) return serialize(plan.id, notebook);
    const values = { ...content, revision: (notebook?.revision || 0) + 1, updated_by: user.id };
    const saved = notebook ? await notebook.update(values, { transaction })
      : await StrategicActionPlanNotebook.create({ ...values, action_plan_id: plan.id }, { transaction });
    return serialize(plan.id, saved);
  });
}
module.exports = { planNotebook, canUseNotebook };
