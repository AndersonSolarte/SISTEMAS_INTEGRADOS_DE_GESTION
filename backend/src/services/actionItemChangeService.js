const policy = require('./actionItemChangePolicy');
const { PLANNING_CHAT_MAILBOX } = require('./actionPlanChatEmailPolicy');

function createActionItemChangeService({ models, sequelize, prepare, save, audit, sendMail, render, escape }) {
  const { StrategicActionItem: Item, StrategicActionPlan: Plan, StrategicActionItemChange: Change, StrategicTerm: Term, StrategicNotification: Notification, User } = models;
  const plain = row => row.toJSON ? row.toJSON() : row;
  const link = (planId, requestId, revision) => '/dashboard/planeacion-efectividad?planId=' + encodeURIComponent(planId) + '&activityChange=' + encodeURIComponent(requestId) + '&changeRevision=' + encodeURIComponent(revision);
  const display = value => value == null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);

  async function context(planId, itemId, transaction) {
    const plan = await Plan.findByPk(planId, { transaction });
    if (!plan || plan.deleted_at) throw policy.fail('Plan de Acción no encontrado.', 404);
    const item = await Item.findByPk(itemId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!item || item.deleted_at || String(item.action_plan_id) !== String(plan.id)) throw policy.fail('Actividad no encontrada en este plan.', 404);
    const term = await Term.findByPk(plan.term_id, { transaction });
    return { plan, item, year: term?.year };
  }

  async function notify(req, request, plan, item, year, transaction, approved, stepChanges = request.changes) {
    stepChanges = policy.reportableChanges(stepChanges);
    const recipients = await User.findAll({ where: { role: 'planeacion_efectividad', estado: 'activo' }, attributes: ['id'], transaction });
    if (!recipients.length) throw policy.fail('No hay una cuenta activa de Planeación y Efectividad para recibir la revisión.', 422);
    const actor = req.user.nombre || req.user.username || String(req.user.id);
    const title = `${approved ? 'Cambio aprobado' : 'Cambio pendiente'} · ${plan.code} · ${item.code}`;
    const message = `${actor} ${approved ? 'aprobó' : 'guardó'} la revisión ${request.revision} de ${item.code}, vigencia ${year}. Campos: ${stepChanges.map(change => change.label).join(', ') || 'sin diferencias con la versión oficial'}`;
    for (const user of recipients) await Notification.create({ user_id: user.id, action_plan_id: plan.id,
      type: 'action_item_change_review', title: title.slice(0, 240), message, link: link(plan.id, request.id, request.revision),
      metadata: { request_id: request.id, revision: request.revision, item_id: item.id, item_code: item.code, year,
        actor_id: req.user.id, actor_name: actor, changes: stepChanges, official_changes: policy.reportableChanges(request.changes), version_changes: stepChanges, status: request.status } }, { transaction });
    if (approved && request.changes.length && plan.responsible_user_id && !recipients.some(user => String(user.id) === String(plan.responsible_user_id))) {
      await Notification.create({ user_id: plan.responsible_user_id, action_plan_id: plan.id, type: 'action_item_change_approved',
        title: `Actividad actualizada · ${item.code}`.slice(0, 240), message: `Planeación y Efectividad aprobó la actualización de ${item.code}, plan ${plan.code}, vigencia ${year}.`,
        link: '/dashboard/plan-accion-mi-plan?planId=' + encodeURIComponent(plan.id), metadata: { item_id: item.id, item_code: item.code, year, version: item.version } }, { transaction });
    }
    return { title, message, actor, step_changes: stepChanges };
  }

  async function email(result) {
    const { request, plan, item, year, notice } = result;
    let origin = '';
    try { const url = new URL(process.env.PUBLIC_FRONTEND_URL || process.env.FRONTEND_URL || result.origin || ''); if (['http:', 'https:'].includes(url.protocol)) origin = url.origin; } catch (_) {}
    const reviewUrl = origin + link(plan.id, request.id, request.revision);
    const rows = notice.step_changes.map(change => `<tr><th style="padding:10px;text-align:left">${escape(change.label)}</th><td style="padding:10px;background:#fff3b0;white-space:pre-wrap">${escape(display(change.before))}</td><td style="padding:10px;background:#dcfce7;white-space:pre-wrap">${escape(display(change.after))}</td></tr>`).join('');
    const rootMailId = `<siac-activity-review-${request.id}-saved-1@unicesmag.edu.co>`;
    const mailId = `<siac-activity-review-${request.id}-${request.status === 'approved' ? 'approved' : 'saved'}-${request.revision}@unicesmag.edu.co>`;
    try {
      const delivery = await sendMail({ to: PLANNING_CHAT_MAILBOX, replyTo: PLANNING_CHAT_MAILBOX,
        subject: `[Revisión ${request.id}] ${plan.code} · ${item.code}`,
        headers: { 'Message-ID': mailId, ...(mailId === rootMailId ? {} : { 'In-Reply-To': rootMailId, References: rootMailId }) },
        text: `${notice.message}\n\n${notice.step_changes.map(change => `${change.label}\nAnterior revisión: ${display(change.before)}\nNuevo: ${display(change.after)}`).join('\n\n')}\n\n${reviewUrl}`,
        html: render({ title: notice.title, introHtml: `<p>${escape(notice.actor)} · Plan ${escape(plan.title || plan.code)} · Vigencia ${escape(year)} · Actividad ${escape(item.code)} · Revisión ${request.revision}</p>`,
          bodyHtml: `<p>${escape(notice.message)}</p><table style="width:100%;border-collapse:collapse"><thead><tr><th>Campo</th><th>${request.status === 'approved' ? 'Anterior oficial' : 'Anterior revisión'}</th><th>${request.status === 'approved' ? 'Aprobado' : 'Propuesto'}</th></tr></thead><tbody>${rows}</tbody></table><p><a href="${escape(reviewUrl)}">Abrir revisión del plan ${escape(plan.code)}</a></p>` }) });
      return { success: delivery?.success === true, suppressed: delivery?.suppressed === true };
    } catch (error) { console.warn('[ActivityReview] Correo pendiente:', error.message); return { success: false }; }
  }

  async function submit({ req, planId, itemId, payload }) {
    policy.assertEditor(req.user);
    const result = await sequelize.transaction(async transaction => {
      const { plan, item, year } = await context(planId, itemId, transaction);
      let request = await Change.findOne({ where: { action_item_id: item.id, status: 'pending' }, transaction });
      if (request) policy.assertRevision(request, payload.expected_proposal_revision);
      else if (payload.expected_proposal_revision) throw policy.fail('La propuesta que estaba editando ya fue finalizada. Actualice la actividad.');
      if (payload.expected_item_version !== undefined && Number(payload.expected_item_version) !== Number(item.version)) throw policy.fail('La actividad oficial cambió mientras la editaba. Actualice antes de proponer cambios.');
      const currentSnapshot = policy.snapshot(plain(item));
      const rebasing = request && (Number(request.base_version) !== Number(item.version) || policy.differences(request.base_snapshot, currentSnapshot).length > 0);
      if (rebasing && req.user.role !== 'planeacion_efectividad') throw policy.fail('La actividad oficial cambió. Planeación y Efectividad debe guardar una nueva revisión para actualizar la comparación antes de aprobar.');
      const base = rebasing ? currentSnapshot : request?.base_snapshot || currentSnapshot;
      const previousProposal = request?.proposed_snapshot || base;
      const draftItem = { ...plain(item), ...previousProposal };
      const supplied = policy.snapshot({ ...draftItem, ...payload, code: item.code,
        custom_values: { ...(draftItem.custom_values || {}), ...(payload.custom_values || {}) } });
      const unchanged = () => ({ request: plain(request), item: plain(item), unchanged: true });
      if (!rebasing && !policy.differences(previousProposal, supplied).length) {
        if (request) return unchanged();
        throw policy.fail('No hay cambios nuevos para guardar.', 422);
      }
      const values = await prepare({ req, actionPlan: plan, item: draftItem, payload: { ...previousProposal, ...payload, code: item.code }, transaction });
      const proposed = policy.snapshot(values);
      const stepChanges = policy.differences(previousProposal, proposed, plan.metadata?.form_schema?.fields);
      if (!stepChanges.length && !rebasing) {
        if (request) return unchanged();
        throw policy.fail('No hay cambios nuevos para guardar.', 422);
      }
      const changes = policy.differences(base, proposed, plan.metadata?.form_schema?.fields);
      const nextRevision = (request?.revision || 0) + 1;
      const history = [...(request?.history || []), { revision: nextRevision, action: 'saved', actor_id: req.user.id,
        actor_name: req.user.nombre || req.user.username, actor_role: req.user.role, created_at: new Date().toISOString(), changes: stepChanges, snapshot: proposed,
        ...(!request || rebasing ? { base_snapshot: base, ...(rebasing ? { rebased_from: request.base_version, previous_base_snapshot: request.base_snapshot } : {}) } : {}) }];
      const previous = request ? plain(request) : null;
      const data = { proposed_snapshot: proposed, changes, history, revision: nextRevision, updated_by: req.user.id,
        ...(rebasing ? { base_snapshot: base, base_version: Number(item.version) } : {}) };
      if (request) await request.update(data, { transaction });
      else request = await Change.create({ ...data, action_plan_id: plan.id, action_item_id: item.id, base_version: Number(item.version), base_snapshot: base, created_by: req.user.id }, { transaction });
      await audit(req, 'action_item.change_proposed', 'action_item_change', request.id, previous, plain(request), payload.justification, transaction);
      const notice = await notify(req, request, plan, item, year, transaction, false, stepChanges);
      return { request: plain(request), plan: plain(plan), item: plain(item), year, notice, origin: req.get?.('origin') };
    });
    return { pending_approval: true, request: result.request, item: result.item, unchanged: result.unchanged === true,
      email_delivery: result.unchanged ? { success: true, skipped: true } : await email(result) };
  }

  async function emailProposer(result) {
    const { request, plan, item, year } = result;
    const deliveries = [];
    for (const recipient of result.proposers) {
      const lastProposal = [...request.history].reverse().find(event => event.action === 'saved' && String(event.actor_id) === String(recipient.id));
      const finalSnapshot = policy.snapshot(item);
      const adjusted = policy.reportableChanges(policy.differences(lastProposal?.snapshot || request.proposed_snapshot, finalSnapshot, plan.metadata?.form_schema?.fields));
      const fields = new Map([...policy.reportableChanges(request.changes), ...adjusted].map(change => [change.key, change]));
      const message = adjusted.length
        ? 'Se tuvieron en cuenta sus observaciones. Planeación y Efectividad realizó ajustes y aprobó la siguiente versión definitiva.'
        : 'Planeación y Efectividad aprobó su propuesta. La actividad quedó actualizada con los siguientes valores definitivos.';
      const heading = `Plan ${plan.code} · Vigencia ${year} · Actividad ${item.code}`;
      const values = [...fields.values()];
      try {
        const delivery = await sendMail({ to: recipient.email, replyTo: PLANNING_CHAT_MAILBOX,
          subject: `[Propuesta resuelta ${request.id}] ${plan.code} · ${item.code}`,
          text: `${heading}\n${message}\n\n${values.map(change => `${change.label}: ${display(change.after)}`).join('\n\n') || 'La actividad conserva los valores oficiales.'}`,
          html: render({ title: 'Su propuesta fue revisada y aprobada', introHtml: `<p>${escape(heading)}</p><p>${escape(message)}</p>`,
            bodyHtml: values.length ? `<table style="width:100%;border-collapse:collapse"><thead><tr><th>Campo</th><th>Valor definitivo</th></tr></thead><tbody>${values.map(change => `<tr><th style="padding:10px;text-align:left">${escape(change.label)}</th><td style="padding:10px;white-space:pre-wrap">${escape(display(change.after))}</td></tr>`).join('')}</tbody></table>` : '<p>La actividad conserva los valores oficiales.</p>' }) });
        deliveries.push({ success: delivery?.success === true, suppressed: delivery?.suppressed === true });
      } catch (error) { console.warn('[ActivityReview] Correo al proponente pendiente:', error.message); deliveries.push({ success: false }); }
    }
    return { success: deliveries.every(delivery => delivery.success), count: deliveries.length };
  }

  async function approve({ req, planId, itemId, requestId, expectedRevision }) {
    policy.assertReviewer(req.user);
    const result = await sequelize.transaction(async transaction => {
      const { plan, item, year } = await context(planId, itemId, transaction);
      const request = await Change.findByPk(requestId, { transaction });
      if (!request || String(request.action_plan_id) !== String(plan.id) || String(request.action_item_id) !== String(item.id)) throw policy.fail('Propuesta no encontrada en esta actividad.', 404);
      policy.assertRevision(request, expectedRevision);
      const previous = plain(request);
      const payload = policy.approvalPayload(request, plain(item));
      const updated = request.changes.length ? await save({ req, actionPlan: plan, item, payload: { ...payload, justification: 'Aprobación de propuesta ' + request.id + ' revisión ' + request.revision }, transaction }) : item;
      await request.update({ status: 'approved', approved_by: req.user.id, approved_at: new Date(), updated_by: req.user.id,
        history: [...request.history, { action: 'approved', revision: request.revision, actor_id: req.user.id, actor_name: req.user.nombre || req.user.username, created_at: new Date().toISOString(), snapshot: request.proposed_snapshot, changes: request.changes }] }, { transaction });
      await audit(req, 'action_item.change_approved', 'action_item_change', request.id, previous, plain(request), 'Aprobación definitiva', transaction);
      const notice = await notify(req, request, plan, updated, year, transaction, true);
      const proposerIds = [...new Set([request.created_by, ...request.history.filter(event => event.actor_role === 'administrador').map(event => event.actor_id)])];
      const proposers = [];
      for (const id of proposerIds) {
        const user = await User.findByPk(id, { attributes: ['id', 'email', 'role', 'estado'], transaction });
        if (user?.role === 'administrador' && user.estado === 'activo' && user.email) proposers.push({ id: user.id, email: user.email });
      }
      return { request: plain(request), plan: plain(plan), item: plain(updated), year, notice, proposers, origin: req.get?.('origin') };
    });
    const planningDelivery = await email(result);
    const proposerDelivery = await emailProposer(result);
    return { pending_approval: false, request: result.request, item: result.item,
      email_delivery: { ...planningDelivery, success: planningDelivery.success && proposerDelivery.success }, proposer_email_delivery: proposerDelivery };
  }

  async function list({ actor, planId }) {
    policy.assertEditor(actor);
    const rows = await Change.findAll({ where: { action_plan_id: planId }, order: [['created_at', 'DESC']] });
    return rows.map(row => ({ ...plain(row), changes: policy.reportableChanges(row.changes), history: row.history.map(event => ({ ...event, changes: policy.reportableChanges(event.changes) })) }));
  }
  return { submit, approve, list };
}

let instance;
function getActionItemChangeService() {
  if (!instance) {
    const domain = require('./strategicPlanningDomainService');
    const template = require('./emailService');
    instance = createActionItemChangeService({ models: require('../models'), sequelize: require('../config/database').sequelize,
      prepare: domain.prepareActionItemValues, save: domain.saveActionItem, audit: domain.audit,
      sendMail: require('./strategicPlanningEmailService').sendStrategicPlanningEmail, render: template.renderInstitutionalTemplate, escape: template.escapeHtml });
  }
  return instance;
}
module.exports = { createActionItemChangeService, getActionItemChangeService };
