const staffRoles = ['administrador', 'planeacion_efectividad', 'planeacion_estrategica'];
const leaderStages = ['owner_validation', 'active', 'monitoring', 'closed'];

function createActionPlanReadAccess(models) {
  return async (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'No autorizado.' });
    if (staffRoles.includes(req.user.role)) return next();
    try {
      const plan = await models.StrategicActionPlan.findByPk(req.params.id, {
        attributes: ['id', 'responsible_user_id', 'responsibility_id', 'status', 'deleted_at']
      });
      if (!plan || plan.deleted_at) return res.status(404).json({ success: false, message: 'Plan de Acción no encontrado.' });
      const executive = await models.UserModulePermission.findOne({ where: {
        user_id: req.user.id, module_key: 'pei_consulta_ejecutiva', can_view: true
      }, attributes: ['id'] });
      if (executive) return next();
      let assigned = String(plan.responsible_user_id) === String(req.user.id);
      if (!assigned && plan.responsibility_id) {
        assigned = Boolean(await models.StrategicResponsibility.findOne({ where: {
          id: plan.responsibility_id, user_id: req.user.id, status: 'active'
        }, attributes: ['id'] }));
      }
      if (assigned && leaderStages.includes(plan.status)) return next();
      return res.status(403).json({ success: false, message: 'No tiene acceso a este Plan de Acción en su estado actual.' });
    } catch (error) { return next(error); }
  };
}

const actionPlanReadAccess = (req, res, next) => createActionPlanReadAccess(require('../models'))(req, res, next);
module.exports = { createActionPlanReadAccess, actionPlanReadAccess };
