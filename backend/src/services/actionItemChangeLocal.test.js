const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

test('PostgreSQL local: repeated admin/planning proposals stay unpublished until atomic approval', { skip: process.env.RUN_ACTIVITY_CHANGE_DB_TESTS !== '1' }, async () => {
  const { sequelize } = require('../config/database');
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host), 'Only a local database may be used');
  const models = require('../models');
  const domain = require('./strategicPlanningDomainService');
  const { createActionItemChangeService } = require('./actionItemChangeService');
  const { User, StrategicTerm: Term, StrategicCatalogItem: Unit, StrategicActionPlan: Plan, StrategicActionItem: Item,
    StrategicActionItemChange: Change, StrategicActionItemVersion: Version, StrategicNotification: Notification } = models;
  await Change.sync(); // Local schema addition; no production connection or deployment.
  const outer = await sequelize.transaction();
  let createdPlanId;
  try {
    const token = crypto.randomUUID().slice(0, 8);
    const term = await Term.findOne({ where: { year: 2026 }, transaction: outer });
    assert.ok(term, 'A local 2026 term is required');
    const users = {};
    for (const [name, role] of [['admin', 'administrador'], ['planning', 'planeacion_efectividad'], ['leader', 'consulta']]) {
      users[name] = await User.create({ nombre: 'Review fixture ' + name, username: 'review-' + name + '-' + token, email: name + '-' + token + '@example.invalid', password: crypto.randomUUID(), role, estado: 'activo' }, { transaction: outer });
    }
    const unit = await Unit.create({ strategic_plan_id: term.strategic_plan_id, catalog_type: 'organizational_unit', code: 'R99' + Date.now().toString().slice(-7), name: 'Local activity review fixture' }, { transaction: outer });
    const plan = await Plan.create({ term_id: term.id, catalog_item_id: unit.id, code: 'TEST-REVIEW-' + token, title: 'Local activity review', responsible_user_id: users.leader.id, created_by: users.admin.id }, { transaction: outer });
    createdPlanId = plan.id;
    assert.ok(await Plan.findByPk(plan.id, { transaction: outer }), 'Fixture plan must be visible in its transaction');
    assert.ok(await require('./actionItemCodingService').planPrefix(plan.id, outer), 'Fixture official code prefix must resolve');
    const item = await Item.create({ action_plan_id: plan.id, code: 'ACT-001', activity: 'Original ' + token, target: '10', custom_values: { official_observations: { S1: 'Keep evidence' } }, created_by: users.admin.id }, { transaction: outer });
    const emails = [];
    let recipientsEnabled = true;
    const service = createActionItemChangeService({ models: { ...models,
      User: { findByPk: User.findByPk.bind(User), findAll: options => recipientsEnabled ? User.findAll({ ...options, where: { ...options.where, id: users.planning.id } }) : [] },
      StrategicActionItemChange: { findOne: Change.findOne.bind(Change), findByPk: Change.findByPk.bind(Change), create: Change.create.bind(Change), findAll: options => Change.findAll({ ...options, transaction: outer }) } },
      sequelize: { transaction: work => sequelize.transaction({ transaction: outer }, work) }, prepare: domain.prepareActionItemValues,
      save: domain.saveActionItem, audit: domain.audit, sendMail: async mail => { emails.push(mail); return { success: true }; }, render: data => data.introHtml + data.bodyHtml, escape: value => String(value ?? '').replace(/</g, '&lt;') });
    const req = name => ({ user: { id: users[name].id, role: users[name].role, nombre: users[name].nombre }, headers: {}, ip: '127.0.0.1', get: () => 'http://localhost:3000' });
    const submit = (name, revision, activity) => service.submit({ req: req(name), planId: plan.id, itemId: item.id, payload: { activity, target: '12', expected_proposal_revision: revision, expected_item_version: 1 } });
    await assert.rejects(service.submit({ req: req('admin'), planId: plan.id, itemId: item.id, payload: { activity: item.activity, expected_proposal_revision: 0, expected_item_version: 1 } }), { statusCode: 422 });
    assert.equal(emails.length, 0, 'Saving untouched fields must not send a notification email');
    const first = await submit('admin', 0, 'Admin proposal ' + token);
    assert.equal(first.pending_approval, true);
    assert.equal(first.request.revision, 1);
    const repeated = await submit('admin', 1, 'Admin proposal ' + token);
    assert.equal(repeated.unchanged, true);
    assert.equal(repeated.request.revision, 1);
    assert.equal(emails.length, 1, 'An unchanged resubmission must not send duplicate mail');
    assert.equal((await Change.findByPk(first.request.id, { transaction: outer })).proposed_snapshot.activity, 'Admin proposal ' + token);
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).activity, 'Original ' + token);
    assert.equal(await Version.count({ where: { action_item_id: item.id }, transaction: outer }), 0);
    await assert.rejects(submit('admin', 0, 'Stale proposal'), { statusCode: 409 });
    await assert.rejects(service.approve({ req: req('admin'), planId: plan.id, itemId: item.id, requestId: first.request.id, expectedRevision: 1 }), { statusCode: 403 });
    await assert.rejects(service.list({ actor: req('leader').user, planId: plan.id }), { statusCode: 403 });
    const second = await submit('planning', 1, 'Planning proposal ' + token);
    const third = await submit('admin', 2, 'Final proposal ' + token);
    assert.equal((await Change.findByPk(first.request.id, { transaction: outer })).proposed_snapshot.activity, 'Final proposal ' + token);
    assert.equal(second.request.revision, 2);
    assert.equal(third.request.history.length, 3);
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).version, 1);
    assert.equal(await Notification.count({ where: { action_plan_id: plan.id, user_id: users.leader.id }, transaction: outer }), 0);
    assert.equal(emails.length, 3);
    assert.ok(emails.every(email => email.to === 'planeacionestrategica@unicesmag.edu.co' && !email.cc && !email.bcc));
    assert.ok(emails[0].html.includes('#fff3b0') && emails[0].html.includes('#dcfce7'));
    assert.equal(emails[0].subject, emails[2].subject);
    assert.equal(emails[2].headers.References, emails[0].headers['Message-ID']);
    assert.deepEqual(third.request.history.map(event => event.actor_role), ['administrador', 'planeacion_efectividad', 'administrador']);
    const notices = await Notification.findAll({ where: { action_plan_id: plan.id }, transaction: outer });
    assert.ok(notices.every(notice => notice.user_id === users.planning.id && notice.metadata.year === 2026));
    assert.ok(notices.every(notice => notice.metadata.official_changes.some(change => change.key === 'activity' && change.before === 'Original ' + token)));
    assert.ok(!emails[1].html.includes('<th style="padding:10px;text-align:left">Meta</th>'), 'A revision must not resend fields left unchanged in that save');
    assert.deepEqual(notices.find(notice => notice.metadata.revision === 2).metadata.changes.map(change => change.key), ['activity']);
    await assert.rejects(service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: first.request.id, expectedRevision: 2 }), { statusCode: 409 });
    await (await Item.findByPk(item.id, { transaction: outer })).update({ custom_values: { official_observations: { S1: 'New evidence while reviewing' } } }, { transaction: outer });
    recipientsEnabled = false;
    await assert.rejects(service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: first.request.id, expectedRevision: 3 }), { statusCode: 422 });
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).activity, 'Original ' + token, 'Failed approval must roll back the official update');
    assert.equal((await Change.findByPk(first.request.id, { transaction: outer })).status, 'pending');
    assert.equal(await Version.count({ where: { action_item_id: item.id }, transaction: outer }), 0);
    assert.equal(emails.length, 3);
    recipientsEnabled = true;
    const approved = await service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: first.request.id, expectedRevision: 3 });
    const final = await Item.findByPk(item.id, { transaction: outer });
    assert.equal(approved.pending_approval, false);
    assert.equal(final.activity, 'Final proposal ' + token);
    assert.equal(final.target, '12');
    assert.equal(final.version, 2);
    assert.equal(final.custom_values.official_observations.S1, 'New evidence while reviewing');
    assert.equal(await Version.count({ where: { action_item_id: item.id }, transaction: outer }), 1);
    assert.equal(approved.request.history.length, 4);
    assert.equal(emails.length, 5);
    assert.equal(emails[4].to, users.admin.email);
    assert.ok(!emails[4].cc && !emails[4].bcc);
    assert.ok(emails[4].text.includes('aprobó su propuesta'));
    assert.ok(emails[4].text.includes(final.activity));
    assert.ok(emails[4].text.includes(plan.code) && emails[4].text.includes('2026'));
    assert.equal(await Notification.count({ where: { action_plan_id: plan.id, user_id: users.leader.id }, transaction: outer }), 1);
    await assert.rejects(service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: first.request.id, expectedRevision: 3 }), { statusCode: 409 });
    const next = await service.submit({ req: req('admin'), planId: plan.id, itemId: item.id, payload: { activity: 'Next cycle ' + token, expected_proposal_revision: 0, expected_item_version: 2 } });
    assert.notEqual(next.request.id, first.request.id);
    assert.equal(next.request.base_snapshot.activity, final.activity);
    assert.equal((await service.list({ actor: req('planning').user, planId: plan.id })).length, 2);
    await (await Item.findByPk(item.id, { transaction: outer })).update({ version: 3 }, { transaction: outer });
    await assert.rejects(service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: next.request.id, expectedRevision: 1 }), { statusCode: 409 });
    assert.equal((await Change.findByPk(next.request.id, { transaction: outer })).status, 'pending');
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).activity, final.activity);
    await assert.rejects(service.submit({ req: req('admin'), planId: plan.id, itemId: item.id, payload: { activity: 'Cannot overwrite new baseline', expected_proposal_revision: 1, expected_item_version: 3 } }), { statusCode: 409 });
    const rebased = await service.submit({ req: req('planning'), planId: plan.id, itemId: item.id, payload: { ...next.request.proposed_snapshot, expected_proposal_revision: 1, expected_item_version: 3 } });
    assert.equal(rebased.request.base_version, 3);
    assert.equal(rebased.request.revision, 2);
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).activity, final.activity);
    await service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: next.request.id, expectedRevision: 2 });
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).version, 4);
    const fieldConflict = await service.submit({ req: req('admin'), planId: plan.id, itemId: item.id, payload: { activity: 'Third cycle ' + token, target: '16', expected_item_version: 4, expected_proposal_revision: 0 } });
    await (await Item.findByPk(item.id, { transaction: outer })).update({ target: '15' }, { transaction: outer });
    await assert.rejects(service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: fieldConflict.request.id, expectedRevision: 1 }), { statusCode: 409 });
    const rebasedField = await service.submit({ req: req('planning'), planId: plan.id, itemId: item.id, payload: { ...fieldConflict.request.proposed_snapshot, target: '15', expected_item_version: 4, expected_proposal_revision: 1 } });
    assert.equal(rebasedField.request.base_snapshot.target, '15');
    await service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: fieldConflict.request.id, expectedRevision: 2 });
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).target, '15');
    const preciseBase = await Item.findByPk(item.id, { transaction: outer });
    const beforeSpaceEmailCount = emails.length;
    const spaceOnly = await service.submit({ req: req('admin'), planId: plan.id, itemId: item.id, payload: { activity: preciseBase.activity + ' ', expected_item_version: preciseBase.version, expected_proposal_revision: 0 } });
    assert.equal(spaceOnly.request.proposed_snapshot.activity, preciseBase.activity + ' ');
    assert.deepEqual(spaceOnly.request.changes.map(change => change.key), ['activity']);
    assert.equal(emails.length, beforeSpaceEmailCount + 1);
    const rawIndicator = 'R-' + item.code + '  Indicador,  ';
    const punctuation = await service.submit({ req: req('planning'), planId: plan.id, itemId: item.id, payload: { activity: preciseBase.activity + ', ', indicator: rawIndicator, expected_item_version: preciseBase.version, expected_proposal_revision: 1 } });
    assert.equal(punctuation.request.proposed_snapshot.indicator, rawIndicator);
    await service.approve({ req: req('planning'), planId: plan.id, itemId: item.id, requestId: spaceOnly.request.id, expectedRevision: 2 });
    const preciseFinal = await Item.findByPk(item.id, { transaction: outer });
    assert.equal(preciseFinal.activity, preciseBase.activity + ', ');
    assert.equal(preciseFinal.indicator, rawIndicator);
    const confirmation = emails.at(-1);
    assert.equal(confirmation.to, users.admin.email);
    assert.ok(confirmation.text.includes('Se tuvieron en cuenta sus observaciones'));
    assert.ok(confirmation.text.includes(preciseFinal.activity));
    assert.ok(confirmation.text.includes(rawIndicator));
    assert.ok(!emails.some(mail => mail.to === users.leader.email), 'Proposal confirmations must never be copied to the plan leader');
    // The same unit in a new year has an independent plan, activity and review.
    const [nextTerm] = await Term.findOrCreate({ where: { strategic_plan_id: term.strategic_plan_id, year: 2027 },
      defaults: { name: 'Vigencia 2027', starts_on: '2027-01-01', ends_on: '2027-12-31' }, transaction: outer });
    const otherPlan = await Plan.create({ term_id: nextTerm.id, catalog_item_id: unit.id, code: 'TEST-NEXT-' + token, title: 'Next year review fixture', created_by: users.admin.id }, { transaction: outer });
    const otherItem = await Item.create({ action_plan_id: otherPlan.id, code: 'ACT-001', activity: preciseFinal.activity, created_by: users.admin.id }, { transaction: outer });
    const independent = await service.submit({ req: req('admin'), planId: otherPlan.id, itemId: otherItem.id,
      payload: { activity: 'Independent next-year proposal ' + token, expected_item_version: 1, expected_proposal_revision: 0 } });
    assert.equal(independent.request.action_plan_id, otherPlan.id);
    assert.equal(independent.request.action_item_id, otherItem.id);
    assert.ok(independent.item.code.startsWith('2027-'));
    assert.ok(!(await service.list({ actor: req('planning').user, planId: plan.id })).some(row => row.id === independent.request.id));
    assert.deepEqual((await service.list({ actor: req('planning').user, planId: otherPlan.id })).map(row => row.id), [independent.request.id]);
    await assert.rejects(service.submit({ req: req('admin'), planId: plan.id, itemId: otherItem.id, payload: { activity: 'Wrong plan' } }), { statusCode: 404 });
    await assert.rejects(service.approve({ req: req('planning'), planId: otherPlan.id, itemId: otherItem.id, requestId: first.request.id, expectedRevision: 3 }), { statusCode: 404 });
    await service.approve({ req: req('planning'), planId: otherPlan.id, itemId: otherItem.id, requestId: independent.request.id, expectedRevision: 1 });
    assert.equal((await Item.findByPk(item.id, { transaction: outer })).activity, preciseFinal.activity);
    const otherNotices = await Notification.findAll({ where: { action_plan_id: otherPlan.id }, transaction: outer });
    assert.ok(otherNotices.length && otherNotices.every(notice => notice.metadata.year === 2027));
  } finally {
    await outer.rollback();
    if (createdPlanId) assert.equal(await Plan.count({ where: { id: createdPlanId } }), 0, 'Fixtures must be rolled back');
    await sequelize.close();
  }
});
