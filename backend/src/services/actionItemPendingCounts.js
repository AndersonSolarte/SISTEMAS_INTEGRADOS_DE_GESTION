const { Op } = require('sequelize');

async function attachPendingChangeCounts(plans, actor, Change) {
  if (!['administrador', 'planeacion_efectividad'].includes(actor?.role) || !plans.length) return plans;
  const counts = await Change.count({ where: { action_plan_id: { [Op.in]: plans.map(plan => plan.id) }, status: 'pending' }, group: ['action_plan_id'] });
  const byPlan = new Map(counts.map(row => [String(row.action_plan_id), Number(row.count)]));
  return plans.map(plan => ({ ...(plan.toJSON ? plan.toJSON() : plan), pending_activity_changes: byPlan.get(String(plan.id)) || 0 }));
}

module.exports = { attachPendingChangeCounts };
