const { clampProgress, fulfillment } = require('./improvementMonitoringRules');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const {
  StrategicPlan,
  StrategicTerm,
  StrategicCatalogItem,
  User,
  StrategicActionPlan,
  StrategicActionItem,
  StrategicActionItemVersion,
  StrategicWorkflowEvent,
  StrategicAuditEvent,
  StrategicMonitoringResult,
  StrategicMonitoringPeriod
} = require('../models');
const { DEFAULT_WORKFLOW } = require('./strategicPlanningBootstrap');
const { reconcileLegacyActionPlans } = require('./strategicLegacyActionPlanService');

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const cleanCode = (value, fallback = 'SIN-CODIGO') => String(value || fallback)
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || fallback;

const requestMeta = (req) => ({
  actor_user_id: req.user?.id || null,
  ip_address: String(req.ip || req.socket?.remoteAddress || '').slice(0, 80),
  session_id: String(req.headers?.['x-session-id'] || '').slice(0, 160)
});

const audit = async (req, action, entityType, entityId, previousValue, newValue, justification, transaction) => (
  StrategicAuditEvent.create({
    ...requestMeta(req), action, entity_type: entityType, entity_id: String(entityId),
    previous_value: previousValue || null, new_value: newValue || null,
    justification: justification || null
  }, { transaction })
);

const getWorkflow = (plan) => {
  const configured = plan?.settings?.workflow;
  if (!configured?.states?.length || !configured?.transitions?.length) {
    return DEFAULT_WORKFLOW;
  }
  const configuredTransitions = Array.isArray(configured.transitions) ? [...configured.transitions] : [];
  for (const defT of DEFAULT_WORKFLOW.transitions) {
    if (!configuredTransitions.some((t) => t.action === defT.action && t.from === defT.from)) {
      configuredTransitions.push(defT);
    }
  }
  return {
    ...configured,
    states: Array.isArray(configured.states) && configured.states.length ? configured.states : DEFAULT_WORKFLOW.states,
    transitions: configuredTransitions
  };
};

const transitionPlan = async ({ req, actionPlan, action, comment = '', metadata = {} }) => {
  const term = await StrategicTerm.findByPk(actionPlan.term_id, { include: [{ model: StrategicPlan, as: 'strategicPlan' }] });
  const workflow = getWorkflow(term?.strategicPlan);
  const transition = workflow.transitions.find((item) => item.action === action && item.from === actionPlan.status);
  if (!transition) {
    const err = new Error(`La acción ${action} no está permitida desde ${actionPlan.status}.`);
    err.statusCode = 409;
    throw err;
  }

  await sequelize.transaction(async (transaction) => {
    const previous = actionPlan.toJSON();
    const currentMeta = { ...(actionPlan.metadata || {}), ...metadata };
    if (action === 'request_owner_adjustments') {
      const adjustmentEntry = {
        comment: String(comment || '').trim(),
        requested_by: req.user.id,
        requested_by_name: req.user.nombre || req.user.username || 'Líder de Dependencia',
        requested_by_email: req.user.email || null,
        requested_at: new Date().toISOString()
      };
      currentMeta.last_adjustment_request = adjustmentEntry;
      currentMeta.adjustments_history = [
        ...(Array.isArray(currentMeta.adjustments_history) ? currentMeta.adjustments_history : []),
        adjustmentEntry
      ];
    } else if (action === 'submit_owner_validation') {
      const responseEntry = {
        comment: String(comment || 'Se ajustó para su revisión.').trim(),
        responded_by: req.user.id,
        responded_by_name: req.user.nombre || req.user.username || 'Planeación y Efectividad',
        responded_at: new Date().toISOString()
      };
      currentMeta.last_planning_response = responseEntry;
      currentMeta.planning_responses_history = [
        ...(Array.isArray(currentMeta.planning_responses_history) ? currentMeta.planning_responses_history : []),
        responseEntry
      ];
    }

    await actionPlan.update({
      status: transition.to,
      metadata: currentMeta,
      updated_by: req.user.id,
      activated_at: transition.to === 'active' ? new Date() : actionPlan.activated_at,
      closed_at: transition.to === 'closed' ? new Date() : actionPlan.closed_at
    }, { transaction });
    await StrategicWorkflowEvent.create({
      action_plan_id: actionPlan.id, from_state: transition.from, to_state: transition.to,
      action, comment: comment || null, metadata: currentMeta, performed_by: req.user.id,
      ip_address: requestMeta(req).ip_address, session_id: requestMeta(req).session_id
    }, { transaction });
    await audit(req, 'workflow.transition', 'action_plan', actionPlan.id, previous, actionPlan.toJSON(), comment, transaction);
  });
  return actionPlan;
};

const prepareActionItemValues = async ({ req, actionPlan, payload, item = null, transaction }) => {
  const code = cleanCode(payload.code || item?.code || `ACT-${Date.now()}`);
  const incomingCustomValues = payload.custom_values
    && typeof payload.custom_values === 'object'
    && !Array.isArray(payload.custom_values)
    ? payload.custom_values
    : {};
  // Los campos configurables viven en JSONB. En una edición se combinan con los
  // valores persistidos para que una solicitud parcial nunca elimine claves
  // históricas que no venían incluidas en el formulario o integración.
  const preservedCustomValues = item?.custom_values
    && typeof item.custom_values === 'object'
    && !Array.isArray(item.custom_values)
    ? item.custom_values
    : {};
  const values = {
    action_plan_id: actionPlan.id,
    strategic_element_id: payload.strategic_element_id || null,
    code,
    activity: String(payload.activity || ''),
    indicator_type: payload.indicator_type || null,
    indicator: payload.indicator || null,
    target: payload.target || null,
    starts_on: payload.starts_on || null,
    ends_on: payload.ends_on || null,
    responsible_catalog_item_id: payload.responsible_catalog_item_id || null,
    co_responsibles: Array.isArray(payload.co_responsibles) ? payload.co_responsibles : [],
    custom_values: { ...preservedCustomValues, ...require('./legacyActionIdentity').stripLegacyProvenance(incomingCustomValues) },
    updated_by: req.user.id
  };
  const termForRelations = await StrategicTerm.findByPk(actionPlan.term_id, { transaction });
  if (termForRelations) {
    const { captureActionPlanSchema } = require('./strategicActionPlanSchemaService');
    const schema = await captureActionPlanSchema(termForRelations.strategic_plan_id, transaction);
    const { relationRole, matchingRelations } = require('./strategicActivityRelations');
    const selections = {};
    (schema?.fields || []).filter((field) => field.active !== false).forEach((field) => {
      const role = relationRole(field);
      const value = values.custom_values[field.key] ?? payload[field.key];
      if (role && value) selections[role] = value;
    });
    if (Object.keys(selections).length > 1 && !matchingRelations(selections).length) {
      throw Object.assign(new Error('El objetivo, lineamiento y macroactividad deben pertenecer a la misma relación del PED.'), { statusCode: 422 });
    }
  }
  const { policyDimensions } = require('./activityPolicyStatisticsService');
  const policyCatalog = await require('./institutionalPolicyCatalogService').listPolicies();
  values.custom_values.policy_statistics = policyDimensions(
    values.custom_values.institutional_policy || values.custom_values.politicas,
    values.custom_values.institutional_policy_lines || values.custom_values.lineasAccionPolitica,
    policyCatalog, preservedCustomValues.policy_statistics
  );
  if (!values.activity.trim()) {
    const firstCustomVal = Object.values(values.custom_values || {}).find((val) => String(val || '').trim().length > 0);
    if (firstCustomVal) {
      values.activity = String(firstCustomVal).trim();
    } else {
      const err = new Error('La actividad es obligatoria.'); err.statusCode = 422; throw err;
    }
  }

  // Validar actividades duplicadas en el mismo Plan de Acción
  const normText = (s) => String(s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const candidateNorm = normText(values.activity);
  const siblingItems = await StrategicActionItem.findAll({
    where: {
      action_plan_id: actionPlan.id,
      deleted_at: null,
      ...(item ? { id: { [Op.ne]: item.id } } : {})
    },
    attributes: ['id', 'code', 'activity', 'custom_values', 'indicator', 'indicator_type', 'target', 'starts_on', 'ends_on',
      'strategic_element_id', 'responsible_catalog_item_id', 'co_responsibles'],
    transaction
  });

  const duplicates = siblingItems.filter((sib) => {
    const sibAct = sib.activity || sib.custom_values?.activity || sib.custom_values?.actividad || '';
    return normText(sibAct) === candidateNorm;
  });

  const duplicate = duplicates[0];
  const annualEdit = duplicate && item?.id && await require('./annualActionPlanDuplicatePolicy').canEditAnnualRevision({
    item, candidates: duplicates, values, plan: actionPlan, Receipt: require('../models').StrategicAnnualCarryForward, transaction
  });
  if (duplicate && !annualEdit) {
    const err = new Error(`No es posible registrar actividades duplicadas. Ya existe la actividad "${duplicate.activity || values.activity}" (${duplicate.code}) en este Plan de Acción.`);
    err.statusCode = 400;
    throw err;
  }
  const coding = require('./actionItemCodingService');
  if (item && coding.ACTIVITY_CODE.test(item.code)) Object.assign(values, coding.codedValues(values, item.code, { preserveWhitespace: true }));
  return values;
};

const withItemTransaction = (transaction, work) => transaction ? work(transaction) : sequelize.transaction(work);
const saveActionItem = async ({ req, actionPlan, payload, item = null, transaction = null }) => withItemTransaction(transaction, async (transaction) => {
  const previous = item?.toJSON() || null;
  const values = await prepareActionItemValues({ req, actionPlan, payload, item, transaction });
  if (item) {
    await StrategicActionItemVersion.create({
      action_item_id: item.id, version: item.version, snapshot: previous,
      justification: payload.justification || null, meeting_id: payload.meeting_id || null, created_by: req.user.id
    }, { transaction });
    values.version = Number(item.version || 1) + 1;
    await item.update(values, { transaction });
  } else {
    item = await StrategicActionItem.create({ ...values, created_by: req.user.id }, { transaction });
  }
  await audit(req, item.version > 1 ? 'action_item.update' : 'action_item.create', 'action_item', item.id, previous, item.toJSON(), payload.justification, transaction);
  return item;
});

const upsertMonitoring = async ({ req, actionItem, periodId, period = null, payload }) => {
  const saved = await sequelize.transaction(async (transaction) => {
    const canManageObservations = ['administrador', 'planeacion_efectividad'].includes(req.user?.role);
    const hasObservation = Object.prototype.hasOwnProperty.call(payload, 'observations');
    if (hasObservation && !canManageObservations) {
      throw Object.assign(new Error('Solo Administrador y Planeación y Efectividad pueden editar o eliminar el concepto oficial.'), { statusCode: 403 });
    }
    const [result, created] = await StrategicMonitoringResult.findOrCreate({
      where: { action_item_id: actionItem.id, monitoring_period_id: periodId },
      defaults: { action_item_id: actionItem.id, monitoring_period_id: periodId, created_by: req.user.id },
      transaction
    });
    const previous = created ? null : result.toJSON();
    const custom = { ...(actionItem.custom_values || {}) };
    if (hasObservation) {
      custom.official_observations = { ...(custom.official_observations || {}), [periodId]: {
        text: payload.observations || '', updated_by: req.user.id, updated_at: new Date().toISOString()
      } };
    }
    if (!created && hasObservation && Object.keys(payload).length === 1) {
      if (period?.position) {
        custom[`observations_s${period.position}`] = payload.observations || '';
      }
      await result.update({ observations: payload.observations || null,
        version: Number(result.version || 1) + 1, updated_by: req.user.id }, { transaction });
      await actionItem.update({ custom_values: custom }, { transaction });
      await audit(req, 'monitoring.observation.update', 'monitoring_result', result.id, previous,
        result.toJSON(), payload.observations ? 'Corrección del concepto oficial' : 'Eliminación del concepto oficial', transaction);
      return result;
    }
    const isPlanningStaff = ['administrador', 'planeacion_estrategica', 'planeacion_efectividad'].includes(req.user?.role);
    const linked = Boolean(actionItem.custom_values?.pm_plan_id || actionItem.custom_values?.source_module === 'plan_mejoramiento');
    const maxPeriodProgress = linked ? 100 : 999;
    let progress = isPlanningStaff && payload.physical_progress !== undefined && payload.physical_progress !== ''
      ? Math.max(0, Math.min(maxPeriodProgress, Number(payload.physical_progress || 0)))
      : Number(result.physical_progress || 0);


    if (isPlanningStaff && payload.indicators_progress && typeof payload.indicators_progress === 'object') {
      const { getActiveIndicators } = require('./actionPlanIndicators');
      let activeIndicators = getActiveIndicators(actionItem);
      const configured = ['Resultado', 'Logro', 'Impacto'].some((kind) => custom[`indicador${kind}Activo`] !== undefined || Boolean(custom[`indicador${kind}`]));
      if (!configured && !actionItem.indicator && !custom.indicator && activeIndicators[0]?.kind === 'principal') {
        activeIndicators = [...new Set(Object.keys(payload.indicators_progress).map((key) => key.toLowerCase()).filter((key) => ['resultado', 'logro', 'impacto', 'principal'].includes(key)))].map((kind) => ({ kind }));
      }
      const totalCount = activeIndicators.length || 1;
      let sumScores = 0;
      let anyScore = false;
      for (const ind of activeIndicators) {
        const v = Object.entries(payload.indicators_progress).find(([key]) => key.toLowerCase() === ind.kind)?.[1];
        const prog = typeof v === 'object' ? Number(v?.progress) : Number(v);
        if (Number.isFinite(prog)) {
          sumScores += Math.min(maxPeriodProgress, Math.max(0, prog));
          anyScore = true;
        }
      }
      if (anyScore && isPlanningStaff) {
        progress = Number((sumScores / totalCount).toFixed(2));
      }
      custom.monitoring_indicators = {
        ...(custom.monitoring_indicators || {}),
        [periodId]: payload.indicators_progress
      };
    }
    await result.update({
      physical_progress: progress,
      achieved_value: Object.prototype.hasOwnProperty.call(payload, 'achieved_value')
        ? (payload.achieved_value || null) : result.achieved_value,
      observations: canManageObservations && hasObservation
        ? (payload.observations || null) : result.observations,
      traffic_light: isPlanningStaff ? (payload.traffic_light || result.traffic_light) : result.traffic_light,
      status: isPlanningStaff && payload.status ? payload.status : (result.status === 'approved' ? 'approved' : 'submitted'),
      version: created ? 1 : Number(result.version || 1) + 1,
      updated_by: req.user.id
    }, { transaction });
    const rows = await StrategicMonitoringResult.findAll({ where: { action_item_id: actionItem.id, deleted_at: null }, transaction });
    const validRows = rows.filter((row) => !row.deleted_at);
    const sumProgress = validRows.reduce((sum, row) => sum + Number(row.physical_progress || 0), 0);
    const currentProgress = linked
      ? fulfillment(validRows)
      : Number(Math.max(0, Math.min(999, sumProgress)).toFixed(2));
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const periodIds = Array.from(new Set(validRows.map((r) => r.monitoring_period_id).filter(Boolean)));
    let periods = period ? [period] : [];
    const missingPeriodIds = periodIds.filter((id) => !periods.some((p) => String(p.id) === String(id)));
    if (linked || (missingPeriodIds.length > 0 && missingPeriodIds.every((id) => uuidRegex.test(String(id))))) {
      const queried = await StrategicMonitoringPeriod.findAll({
        where: { id: { [Op.in]: periodIds } },
        transaction
      });
      periods = queried.length ? queried : periods;
    }
    for (const row of validRows) {
      const matchedPeriod = periods.find((p) => String(p.id) === String(row.monitoring_period_id));
      if (matchedPeriod?.position) {
        custom[`progress_s${matchedPeriod.position}`] = linked
          ? clampProgress(row.physical_progress)
          : Number(Math.max(0, Math.min(999, Number(row.physical_progress || 0))).toFixed(2));
        custom[`observations_s${matchedPeriod.position}`] = row.observations || '';
      }
    }
    if (linked) {
      const currentPeriod = periods.find((p) => String(p.id) === String(periodId));
      if (currentPeriod) {
        const cutDate = payload.fechaSeguimiento || payload.cut_date || String(currentPeriod.ends_on || '').slice(0, 10);
        custom.pm_monitoring_dates = { ...(custom.pm_monitoring_dates || {}), [currentPeriod.position]: cutDate };
      }
    }
    custom.total_progress = currentProgress;
    await actionItem.update({ current_progress: currentProgress, custom_values: custom, updated_by: req.user.id }, { transaction });
    await audit(req, 'monitoring.upsert', 'monitoring_result', result.id, previous, result.toJSON(), payload.justification, transaction);
    return result;
  });
  require('./strategicPlanningStatsService').invalidateStatsCache();
  return saved;
};

const findActionPlans = async ({ year, termId, status, catalogItemId, includeItems = false, reconcileLegacy = false, summary = false } = {}) => {
  if (reconcileLegacy) {
    await reconcileLegacyActionPlans();
  }
  const termWhere = {};
  if (year) termWhere.year = Number(year);
  const where = { deleted_at: null };
  if (termId) where.term_id = termId;
  if (status) where.status = status;
  if (catalogItemId) where.catalog_item_id = catalogItemId;

  const includes = [
    { model: StrategicTerm, as: 'term', where: termWhere, include: [{ model: StrategicPlan, as: 'strategicPlan' }] },
    { model: StrategicCatalogItem, as: 'organizationalUnit' },
    { model: User, as: 'responsibleUser', attributes: ['id', 'nombre', 'email', 'dependencia', 'cargo'], required: false }
  ];

  if (includeItems) {
    includes.push({ model: StrategicActionItem, as: 'items', where: { deleted_at: null }, required: false });
  }

  return StrategicActionPlan.findAll({
    where,
    // Cards and polling do not need hundreds of duplicated capture schemas.
    // Project JSONB in SQL so neither Node nor the browser loads that payload.
    ...(summary ? { attributes: { exclude: ['metadata'], include: [
      [sequelize.literal('"StrategicActionPlan"."metadata" - \'form_schema\''), 'metadata']
    ] } } : {}),
    include: includes,
    order: [['created_at', 'DESC']]
  });
};

module.exports = { sha256, cleanCode, requestMeta, audit, getWorkflow, transitionPlan, saveActionItem, prepareActionItemValues, upsertMonitoring, findActionPlans };
