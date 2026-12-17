const { Op } = require('sequelize');
const { planningContent, fingerprint, calendarYear } = require('./annualActionPlanContent');
const { dependencyCode, scopeFromPlanCode } = require('./legacyActionScope');

const unitIdentity = unit => dependencyCode(String(unit?.code || '').replace(/^DEP-/i, ''))
  || dependencyCode(unit?.metadata?.legacy_dependency_code);

function createAnnualActionPlanService({ models, sequelize, captureSchema, enqueueRepository = async () => {} }) {
  const { StrategicPlan: Ped, StrategicTerm: Term, StrategicCatalogItem: Unit,
    StrategicActionPlan: Plan, StrategicActionItem: Item, StrategicAnnualCarryForward: Receipt,
    StrategicResponsibility: Responsibility, StrategicMonitoringResult: Monitoring,
    StrategicActionItemVersion: Version, StrategicAuditEvent: Audit, User } = models;

  const recordAudit = (actor, action, entity, id, previous, next, transaction) => Audit.create({
    actor_user_id: actor, action, entity_type: entity, entity_id: String(id),
    previous_value: previous, new_value: next,
    justification: 'Sincronización automática de formulación entre vigencias del mismo PED.'
  }, { transaction });

  async function syncPlan(sourceId, { year = calendarYear(), dryRun = false } = {}) {
    const report = { sourcePlanId: sourceId, createdPlans: 0, createdItems: 0, updatedItems: 0, matchedItems: 0, skippedItems: 0 };
    let changedTerm = null;
    await sequelize.transaction(async transaction => {
      // Workers in different Node processes serialize the destination term. This
      // transaction-level lock is released on commit, crash or rollback.
      await sequelize.query("SET LOCAL lock_timeout = '5s'", { transaction });
      const source = await Plan.findByPk(sourceId, { transaction });
      if (!source || source.deleted_at || !['active', 'monitoring', 'closed'].includes(source.status)) return;
      const origin = await Term.findByPk(source.term_id, { transaction });
      if (!origin || Number(origin.year) !== Number(year) || ['inactive', 'archived'].includes(origin.status)) return;
      const ped = await Ped.findByPk(origin.strategic_plan_id, { transaction });
      if (!ped || ped.deleted_at || ped.status !== 'active'
        || Number(year) < Number(String(ped.starts_on).slice(0, 4))
        || Number(year) + 1 > Number(String(ped.ends_on).slice(0, 4))) return;
      const destination = await Term.findOne({ where: { strategic_plan_id: ped.id, year: Number(year) + 1 }, transaction });
      // PED setup owns creation/configuration of terms and periods. Never invent
      // an unconfigured year or reactivate a disabled/closed destination.
      if (!destination || ['closed', 'inactive', 'archived'].includes(destination.status)) return;
      const [[lock]] = await sequelize.query('SELECT pg_try_advisory_xact_lock(hashtext(:key)) AS acquired', {
        replacements: { key: `annual-action-plan:${destination.id}` }, transaction
      });
      if (!lock.acquired) return;
      let unit = await Unit.findByPk(source.catalog_item_id, { transaction });
      if (!unit || !unit.active || String(unit.strategic_plan_id) !== String(ped.id)) return;
      // Historical LEG-Rxx and the official Rxx can coexist in the same PED.
      // Resolve their official identity rather than making a second annual plan.
      const identity = unitIdentity(unit) || dependencyCode((scopeFromPlanCode(source.code)
        || source.metadata?.legacy_dependency_scope || '').split(':')[1]);
      const aliases = identity ? (await Unit.findAll({ where: { strategic_plan_id: ped.id, catalog_type: 'organizational_unit' }, transaction }))
        .filter(candidate => unitIdentity(candidate) === identity) : [unit];
      const unitIds = [...new Set([unit.id, ...aliases.map(candidate => candidate.id)])];
      const plans = await Plan.findAll({ where: { term_id: destination.id, catalog_item_id: { [Op.in]: unitIds } }, transaction, lock: transaction.LOCK.UPDATE });
      const active = plans.filter(plan => !plan.deleted_at);
      if (active.length > 1) throw new Error(`Más de un plan destino para ${destination.id}/${source.catalog_item_id}; se conserva todo sin cambios.`);
      let target = active[0];
      if (!target && plans.length) return; // Explicit annual deletion is a tombstone.
      if (target && target.status === 'closed') return;
      if (!target) {
        const official = aliases.filter(candidate => candidate.active && /^R\d+$/i.test(candidate.code));
        if (official.length > 1) throw new Error(`Dependencia oficial ambigua para ${source.id}; no se crea un plan duplicado.`);
        unit = official[0] || unit;
      }
      const assignment = await Responsibility.findOne({ where: { term_id: destination.id, catalog_item_id: unit.id,
        action_plan_id: null, responsibility_type: 'reference_leader', status: 'active' }, transaction });
      const ownerId = assignment?.user_id || source.responsible_user_id;
      const owner = ownerId && await User.findOne({ where: { id: ownerId, estado: 'activo' }, transaction });
      if (!target && !owner) throw new Error(`No hay líder activo para crear el plan destino de ${source.id}.`);
      const actor = source.updated_by || source.created_by;
      if (!actor) throw new Error(`No hay autor de origen para la trazabilidad de ${source.id}.`);
      const schema = target?.metadata?.form_schema || await captureSchema(ped.id, transaction);
      const sourceSchema = source.metadata?.form_schema || schema;
      const comparisonSchema = { fields: [...(sourceSchema.fields || []), ...(schema.fields || [])] };
      if (!target) {
        report.createdPlans++;
        if (!dryRun) {
          const base = `${destination.year}-${identity || unit.code}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 65);
          let code = base;
          let suffix = 1;
          while (await Plan.count({ where: { code }, transaction })) code = `${base}-${++suffix}`;
          target = await Plan.create({ term_id: destination.id, catalog_item_id: unit.id, responsible_user_id: owner.id,
            code, title: `Plan de Acción ${unit.name} ${destination.year}`.slice(0, 300), status: 'convocation',
            workflow_version: ped.configuration_version, instrument_version: ped.configuration_version,
            metadata: { form_schema: schema, formulation_starts_on: destination.metadata?.formulation_starts_on || `${destination.year}-01-01`,
              formulation_ends_on: destination.metadata?.formulation_ends_on || `${destination.year}-03-31`, formulation_extensions: [],
              annual_origin: { plan_id: source.id, term_id: origin.id } }, created_by: actor, updated_by: actor
          }, { transaction });
          if (!assignment) await Responsibility.create({ term_id: destination.id, catalog_item_id: unit.id,
            action_plan_id: null, user_id: owner.id, responsibility_type: 'reference_leader', status: 'active',
            starts_on: destination.starts_on, created_by: actor }, { transaction });
          const responsibility = await Responsibility.create({ term_id: destination.id, catalog_item_id: unit.id,
            action_plan_id: target.id, user_id: owner.id, responsibility_type: 'action_plan_leader', status: 'active',
            starts_on: destination.starts_on, created_by: actor }, { transaction });
          await target.update({ responsibility_id: responsibility.id }, { transaction });
          await recordAudit(actor, 'annual.plan.create', 'action_plan', target.id, null, target.toJSON(), transaction);
          changedTerm = destination.id;
        }
      }
      const sourceItems = await Item.findAll({ where: { action_plan_id: source.id, deleted_at: null }, transaction, order: [['id', 'ASC']] });
      const targetItems = target ? await Item.findAll({ where: { action_plan_id: target.id }, transaction, lock: transaction.LOCK.UPDATE }) : [];
      const receipts = await Receipt.findAll({ where: { source_plan_id: source.id, target_term_id: destination.id }, transaction, order: [['created_at', 'DESC'], ['id', 'DESC']] });
      for (const item of sourceItems) {
        // Imported/linked activities become independent annual formulation;
        // planningContent deliberately omits links back to other modules.
        const incoming = planningContent(item, comparisonSchema, Number(destination.year), Number(origin.year));
        const sourceHash = fingerprint(incoming);
        const history = receipts.filter(receipt => String(receipt.source_item_id) === String(item.id));
        if (history.some(receipt => receipt.source_fingerprint === sourceHash)) { report.skippedItems++; continue; }
        const same = targetItems.find(candidate => fingerprint(planningContent(candidate, comparisonSchema)) === sourceHash);
        const previous = history[0];
        let result = same;
        let operation = same ? (same.deleted_at ? 'deleted' : 'matched') : 'created';
        let automatic = false;
        if (!same && previous) {
          const linked = targetItems.find(candidate => String(candidate.id) === String(previous.target_item_id));
          if (!linked || linked.deleted_at) {
            // A new source version may be copied after deletion; the deleted
            // source version itself is already suppressed by its receipt.
          } else if (previous.automatic_copy
            && ['convocation', 'meeting_scheduled', 'formulation', 'adjustments'].includes(target.status)
            && linked.status === 'active'
            && fingerprint(planningContent(linked, comparisonSchema)) === previous.target_fingerprint
            && linked.current_progress == null
            && !await Monitoring.count({ where: { action_item_id: linked.id, deleted_at: null }, transaction })) {
            result = linked; operation = 'updated'; automatic = true;
            if (!dryRun) {
              const before = linked.toJSON();
              await Version.create({ action_item_id: linked.id, version: linked.version, snapshot: before,
                justification: 'Actualización automática desde la vigencia anterior.', created_by: actor }, { transaction });
              // Preserve destination-only execution/provenance even when it is
              // empty. Nothing from the origin's annual execution is copied.
              const preserved = { ...linked.custom_values };
              for (const key of Object.keys(planningContent(linked, comparisonSchema).custom_values)) delete preserved[key];
              await linked.update({ ...incoming, custom_values: { ...preserved, ...incoming.custom_values },
                version: Number(linked.version || 1) + 1, updated_by: actor }, { transaction });
              await recordAudit(actor, 'annual.item.update', 'action_item', linked.id, before, linked.toJSON(), transaction);
            }
          }
        }
        if (operation === 'created') {
          report.createdItems++;
          if (!dryRun) {
            result = await Item.create({ ...incoming, action_plan_id: target.id, code: `ACT-${item.id}`,
              current_progress: null, status: 'active', version: 1, created_by: actor, updated_by: actor }, { transaction, annualCarryForward: true });
            automatic = true;
            targetItems.push(result);
            await recordAudit(actor, 'annual.item.create', 'action_item', result.id, null, result.toJSON(), transaction);
          } else targetItems.push({ ...incoming, deleted_at: null });
        } else if (operation === 'updated') report.updatedItems++;
        else if (operation === 'matched') report.matchedItems++;
        else report.skippedItems++;
        if (!dryRun) {
          await Receipt.create({ source_plan_id: source.id, source_item_id: item.id, target_term_id: destination.id,
            target_plan_id: target.id, target_item_id: result?.id || null, source_fingerprint: sourceHash,
            target_fingerprint: result ? fingerprint(planningContent(result, comparisonSchema)) : null,
            operation, automatic_copy: automatic }, { transaction });
          if (['created', 'updated'].includes(operation)) changedTerm = destination.id;
        }
      }
      // Persist the repository job atomically with the projected records. A
      // failure rolls this plan back and the next tick retries it in full.
      if (changedTerm) await enqueueRepository(changedTerm, actor, transaction);
    });
    return report;
  }

  async function reconcile({ now = new Date(), dryRun = false } = {}) {
    const year = calendarYear(now);
    const terms = await Term.findAll({ where: { year } });
    if (!terms.length) return [];
    const plans = await Plan.findAll({ where: { term_id: { [Op.in]: terms.map(term => term.id) },
      deleted_at: null, status: { [Op.in]: ['active', 'monitoring', 'closed'] } }, order: [['id', 'ASC']] });
    const reports = [];
    for (const plan of plans) {
      try { reports.push(await syncPlan(plan.id, { year, dryRun })); }
      catch (error) {
        console.error('[Annual action plans] Se reintentará el plan', plan.id, error.message);
        reports.push({ sourcePlanId: plan.id, error: error.message });
      }
    }
    return reports;
  }
  return { syncPlan, reconcile };
}

let service;
const getService = () => service || (service = createAnnualActionPlanService({ models: require('../models'),
  sequelize: require('../config/database').sequelize,
  captureSchema: require('./strategicActionPlanSchemaService').captureActionPlanSchema,
  enqueueRepository: (termId, createdBy, transaction) => require('./strategicPlanningDriveService').enqueueActionRepositorySync({
    termId, createdBy, transaction, reason: 'annual_carry_forward'
  })
}));
let timer;
let running = false;
async function tick() {
  if (running) return;
  running = true;
  try { await getService().reconcile(); }
  catch (error) { console.error('[Annual action plans] Reintento automático pendiente:', error.message); }
  finally { running = false; }
}
function startAnnualActionPlanWorker() {
  if (timer || process.env.SIAC_ANNUAL_CARRY_FORWARD_ENABLED === 'false') return;
  timer = setInterval(tick, Math.max(10000, Number(process.env.SIAC_ANNUAL_CARRY_FORWARD_INTERVAL_MS) || 30000));
  timer.unref?.();
  setTimeout(tick, 5000).unref?.();
}
module.exports = { createAnnualActionPlanService, startAnnualActionPlanWorker, reconcileAnnualActionPlans: options => getService().reconcile(options) };
