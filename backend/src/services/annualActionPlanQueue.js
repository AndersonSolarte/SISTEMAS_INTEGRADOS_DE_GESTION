const { Op } = require('sequelize');
const { calendarYear, planningContent, fingerprint } = require('./annualActionPlanContent');
const { afterAnnualCommit } = require('./annualActionPlanRealtime');

function createAnnualQueue({ models, sequelize, apply, captureSchema = async () => ({ fields: [] }), now = () => new Date() }) {
  const { StrategicAnnualProjectionJob: Job, StrategicAnnualCarryForward: Receipt,
    StrategicActionPlan: Plan, StrategicActionItem: Item, StrategicTerm: Term, StrategicPlan: Ped, StrategicCatalogItem: Unit,
    StrategicAuditEvent: Audit } = models;
  async function context(planId, transaction, savedAt) {
    const plan = await Plan.findByPk(planId, { transaction });
    if (!plan || plan.deleted_at || !['active', 'monitoring', 'closed'].includes(plan.status)) return null;
    const term = await Term.findByPk(plan.term_id, { transaction });
    if (!term || Number(term.year) !== calendarYear(savedAt) || ['inactive', 'archived'].includes(term.status)) return null;
    const ped = await Ped.findByPk(term.strategic_plan_id, { transaction });
    if (!ped || ped.deleted_at || ped.status !== 'active' || Number(term.year) + 1 > Number(String(ped.ends_on).slice(0, 4))) return null;
    const destination = await Term.findOne({ where: { strategic_plan_id: ped.id, year: Number(term.year) + 1 }, transaction });
    let destinationFields = [];
    if (destination) {
      const { dependencyCode, scopeFromPlanCode } = require('./legacyActionScope');
      const identity = unit => dependencyCode(String(unit?.code || '').replace(/^DEP-/i, '')) || dependencyCode(unit?.metadata?.legacy_dependency_code);
      const unit = await Unit.findByPk(plan.catalog_item_id, { transaction });
      const code = identity(unit) || dependencyCode((scopeFromPlanCode(plan.code) || plan.metadata?.legacy_dependency_scope || '').split(':')[1]);
      const aliases = code ? (await Unit.findAll({ where: { strategic_plan_id: ped.id, catalog_type: 'organizational_unit' }, transaction }))
        .filter(candidate => identity(candidate) === code) : [];
      const ids = [...new Set([plan.catalog_item_id, ...aliases.map(row => row.id)])];
      const targets = await Plan.findAll({ where: { term_id: destination.id, catalog_item_id: { [Op.in]: ids }, deleted_at: null },
        attributes: ['metadata'], transaction });
      destinationFields = targets.flatMap(target => target.metadata?.form_schema?.fields || []);
    }
    return { plan, term, ped, destination, destinationFields };
  }
  async function captureItem(item, options = {}, capturedContext = null) {
    if (options.annualCarryForward || item.deleted_at) return;
    if (!options.transaction) return sequelize.transaction(transaction => captureItem(item, { ...options, transaction }));
    const savedAt = now();
    const tx = options.transaction;
    const ctx = capturedContext || await context(item.action_plan_id, tx, savedAt);
    if (!ctx) return;
    const { plan, term, ped, destination } = ctx;
    const storedSchema = plan.metadata?.form_schema || await captureSchema(ped.id, tx);
    const fields = [...(storedSchema.fields || []), ...ctx.destinationFields].map(({ key, label, data_type }) => ({ key, label, data_type }));
    const schema = { fields };
    const snapshot = { ...planningContent(item, schema), id: item.id, code: item.code };
    const hash = fingerprint(planningContent(snapshot, schema, Number(term.year) + 1, Number(term.year)));
    if (destination && await Receipt.findOne({ where: { source_item_id: item.id, target_term_id: destination.id, source_fingerprint: hash }, transaction: tx })) return;
    const [job, created] = await Job.findOrCreate({ where: { source_item_id: item.id, target_year: Number(term.year) + 1, source_fingerprint: hash },
      defaults: { strategic_plan_id: ped.id, source_term_id: term.id, target_term_id: destination?.id || null,
        source_year: term.year, source_plan_id: plan.id, source_plan_code: plan.code, snapshot, schema_fields: fields,
        source_actor_id: item.updated_by || item.created_by || plan.updated_by || plan.created_by,
        status: 'queued', next_attempt_at: savedAt }, transaction: tx });
    if (created) afterAnnualCommit(plan.id, options);
    return job;
  }
  async function capturePlan(planId, options = {}) {
    if (options.annualCarryForward) return;
    if (!options.transaction) return sequelize.transaction(transaction => capturePlan(planId, { ...options, transaction }));
    const ctx = await context(planId, options.transaction, now());
    if (!ctx) return;
    const items = await Item.findAll({ where: { action_plan_id: planId, deleted_at: null }, transaction: options.transaction });
    for (const item of items) await captureItem(item, options, ctx);
    // Persist the header too: an empty plan created on December 31 must not
    // lose its destination when the worker resumes after midnight.
    if (!items.length) {
      const { plan, term, ped, destination } = ctx;
      const hash = fingerprint({ plan: plan.id, target_year: Number(term.year) + 1, header_only: true });
      const [, created] = await Job.findOrCreate({ where: { source_item_id: plan.id, target_year: Number(term.year) + 1, source_fingerprint: hash },
        defaults: { strategic_plan_id: ped.id, source_term_id: term.id, target_term_id: destination?.id || null,
          source_year: term.year, source_plan_id: plan.id, source_plan_code: plan.code,
          snapshot: { id: plan.id, activity: 'Plan sin actividades', _annual_plan_only: true }, schema_fields: [],
          source_actor_id: plan.updated_by || plan.created_by, status: 'queued', next_attempt_at: now() }, transaction: options.transaction });
      if (created) afterAnnualCommit(planId, options);
    }
  }
  async function captureCurrent() {
    const terms = await Term.findAll({ where: { year: calendarYear(now()) }, attributes: ['id'] });
    if (!terms.length) return;
    const plans = await Plan.findAll({ where: { term_id: { [Op.in]: terms.map(term => term.id) },
      deleted_at: null, status: { [Op.in]: ['active', 'monitoring', 'closed'] } }, attributes: ['id'] });
    for (const plan of plans) {
      try { await capturePlan(plan.id); }
      catch (error) { console.error('[Annual queue] Captura pendiente:', plan.id, error.message); }
    }
  }
  async function processJobs({ planId = null, limit = 50 } = {}) {
    let processed = 0;
    while (processed < limit) {
      const job = await sequelize.transaction(async transaction => {
        const row = await Job.findOne({ where: { ...(planId ? { source_plan_id: planId } : {}), [Op.or]: [
          { status: { [Op.in]: ['queued', 'retrying'] }, next_attempt_at: { [Op.lte]: now() } },
          { status: 'processing', leased_until: { [Op.lt]: now() } }
        ] }, order: [['created_at', 'ASC'], ['id', 'ASC']], transaction, lock: transaction.LOCK.UPDATE, skipLocked: true });
        if (!row) return null;
        await row.update({ status: 'processing', attempts: Number(row.attempts || 0) + 1,
          leased_until: new Date(now().getTime() + 120000) }, { transaction });
        return row;
      });
      if (!job) break;
      try {
        const report = await apply(job.toJSON());
        await job.update({ status: report.requiresReview ? 'pending_review' : report.cancelled ? 'cancelled' : 'completed',
          target_plan_id: report.targetPlanId || job.target_plan_id, leased_until: null, last_error: null,
          resolved_at: report.requiresReview ? null : now() });
      } catch (error) {
        console.error('[Annual queue] Traslado pendiente:', job.id, error.message);
        const publicError = error.name?.startsWith('Sequelize') ? 'No se pudo completar el traslado. El sistema reintentará automáticamente.'
          : String(error.message || 'Traslado pendiente.').slice(0, 600);
        await job.update({ status: 'retrying', leased_until: null, last_error: publicError,
          next_attempt_at: new Date(now().getTime() + Math.min(3600000, 1000 * 2 ** Math.min(job.attempts, 12))) });
      }
      processed++;
    }
    return processed;
  }
  const assertViewer = actor => {
    if (!['administrador', 'planeacion_efectividad'].includes(actor?.role)) throw Object.assign(new Error('No tiene acceso a los traslados entre vigencias.'), { statusCode: 403 });
  };
  async function list({ actor, pedId }) {
    assertViewer(actor);
    if (!pedId) throw Object.assign(new Error('Seleccione un PED.'), { statusCode: 422 });
    const rows = await Job.findAll({ where: { strategic_plan_id: pedId, status: { [Op.in]: ['queued', 'processing', 'retrying', 'pending_review'] } },
      order: [[sequelize.literal("CASE status WHEN 'pending_review' THEN 0 WHEN 'retrying' THEN 1 ELSE 2 END"), 'ASC'], ['created_at', 'ASC']], limit: 200 });
    const total = await Job.count({ where: { strategic_plan_id: pedId, status: { [Op.in]: ['queued', 'processing', 'retrying', 'pending_review'] } } });
    return { total, rows: rows.map(row => ({ ...row.toJSON(), projection: planningContent(row.snapshot, { fields: row.schema_fields }, row.target_year, row.source_year) })) };
  }
  async function review({ actor, id, decision }) {
    assertViewer(actor);
    if (actor.role !== 'planeacion_efectividad') throw Object.assign(new Error('Solo Planeación y Efectividad puede aprobar o descartar incorporaciones.'), { statusCode: 403 });
    if (!['approve', 'reject'].includes(decision)) throw Object.assign(new Error('Decisión no válida.'), { statusCode: 422 });
    return sequelize.transaction(async transaction => {
      const job = await Job.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!job || job.status !== 'pending_review') throw Object.assign(new Error('Este traslado ya fue resuelto o no está pendiente de revisión.'), { statusCode: 409 });
      let report = null;
      if (decision === 'approve') report = await apply(job.toJSON(), { approved: true, actorId: actor.id, transaction });
      if (report?.cancelled) throw Object.assign(new Error('El origen o destino fue eliminado. Descarte este traslado; no se incorporó ninguna actividad.'), { statusCode: 409 });
      await job.update({ status: decision === 'approve' ? 'approved' : 'rejected', resolved_at: now(), resolved_by: actor.id, last_error: null }, { transaction });
      await Audit.create({ actor_user_id: actor.id, action: `annual.projection.${decision}`, entity_type: 'annual_projection', entity_id: job.id,
        new_value: { status: job.status, source_year: job.source_year, target_year: job.target_year, target_plan_id: report?.targetPlanId || job.target_plan_id } }, { transaction });
      return job.toJSON();
    });
  }
  return { captureItem, capturePlan, captureCurrent, process: processJobs, list, review };
}

let queue;
const getAnnualQueue = () => queue ||= createAnnualQueue({ models: require('../models'), sequelize: require('../config/database').sequelize,
  captureSchema: require('./strategicActionPlanSchemaService').captureActionPlanSchema,
  apply: (event, options) => require('./annualActionPlanService').applyAnnualProjection(event, options) });
module.exports = { createAnnualQueue, getAnnualQueue,
  captureAnnualItem: (...args) => getAnnualQueue().captureItem(...args), captureAnnualPlan: (...args) => getAnnualQueue().capturePlan(...args),
  captureCurrentAnnualPlans: () => getAnnualQueue().captureCurrent(), processAnnualQueue: options => getAnnualQueue().process(options) };
