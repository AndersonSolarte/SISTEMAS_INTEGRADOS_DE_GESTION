const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { createArchiveNotifier } = require('./meetingMinuteArchiveService');
const DAY = 86400000;
const lte = Symbol('lte');

function fixture(notify) {
  const rows = [
    { id: 'expired', created_at: Date.now() - 31 * DAY, deleted_at: null, archive_notified_at: null },
    { id: 'new', created_at: Date.now() - 29 * DAY, deleted_at: null, archive_notified_at: null },
    { id: 'deleted', created_at: Date.now() - 31 * DAY, deleted_at: new Date(), archive_notified_at: null },
    { id: 'sent', created_at: Date.now() - 31 * DAY, deleted_at: null, archive_notified_at: new Date() }
  ];
  const matches = (r, w) => r.created_at <= w.created_at[lte] && r.deleted_at === w.deleted_at && r.archive_notified_at === w.archive_notified_at && (!w.id || r.id === w.id);
  rows.forEach((r) => {
    r.reload = async () => r;
    r.update = async (values) => Object.assign(r, values);
  });
  const run = createArchiveNotifier({
    sequelize: { transaction: async (fn) => fn({ LOCK: { UPDATE: 'UPDATE' } }) },
    Minute: {
      findAll: async ({ where }) => rows.filter((r) => matches(r, where)),
      findOne: async ({ where, lock, skipLocked }) => {
        assert.equal(lock, 'UPDATE'); assert.equal(skipLocked, true);
        return rows.find((r) => matches(r, where));
      }
    }, includes: [], Op: { lte }, retentionMs: 30 * DAY, notify, logger: { warn() {} }
  });
  return { rows, run };
}

test('avisa solo vencidas, conserva marca y no repite en siguientes ciclos', async () => {
  const sent = [];
  const { rows, run } = fixture(async (r) => sent.push(r.id));
  await run(); await run();
  assert.deepEqual(sent, ['expired']);
  assert.ok(rows[0].archive_notified_at instanceof Date);
});

test('fallo de correo permite reintento sin marcar como enviado', async () => {
  let fail = true;
  const { rows, run } = fixture(async () => { if (fail) throw new Error('SMTP'); });
  await run(); assert.equal(rows[0].archive_notified_at, null);
  fail = false; await run(); assert.ok(rows[0].archive_notified_at);
});

test('ciclos simultáneos no duplican el envío', async () => {
  let count = 0;
  const { run } = fixture(async () => { count++; });
  await Promise.all([run(), run()]);
  assert.equal(count, 1);
});

test('envía original incompleto únicamente al responsable y rechaza correo suprimido', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../controllers/meetingMinuteController.js'), 'utf8');
  const code = source.slice(source.indexOf('const startArchiveNotifications ='), source.indexOf('const addRetentionMetadata ='));
  let notify;
  let mail;
  let suppressed = false;
  const start = vm.runInNewContext(`${code}\nstartArchiveNotifications`, {
    require: () => ({ createArchiveNotifier: (options) => { notify = options.notify; return async () => {}; } }),
    sequelize: {}, DigitalMeetingMinute: {}, DigitalMeetingParticipant: {}, DigitalMeetingSignature: {}, Documento: {}, Op: {},
    MINUTE_RETENTION_MS: 30 * DAY, MINUTE_RETENTION_DAYS: 30,
    resolveMinutePrimaryResponsible: async (minute, options) => {
      assert.equal(options.allowCreatorFallback, false);
      return minute.responsible;
    },
    buildSignedMinutePdfBuffer: async (minute, options) => {
      assert.equal(options.hideSignatures, false);
      assert.equal(minute.status, 'in_signatures');
      return Buffer.from('%PDF');
    },
    sendInstitutionalEmail: async (options) => { mail = options; return { success: true, suppressed }; },
    renderInstitutionalTemplate: () => 'HTML', escapeHtml: (s) => s,
    setInterval: () => ({ unref() {} }), console
  });
  start();
  const minute = { code: 'ACTA-TEST', status: 'in_signatures', responsible: { name: 'Responsable', email: 'responsable@example.com' } };
  await notify(minute);
  assert.equal(mail.to, 'responsable@example.com');
  assert.equal(mail.cc, undefined); assert.equal(mail.bcc, undefined);
  assert.equal(mail.attachments[0].content.toString(), '%PDF');
  assert.match(mail.text, /aunque existan firmas pendientes/);
  suppressed = true; await assert.rejects(notify(minute), /transporte/);
  await assert.rejects(notify({ ...minute, responsible: null }), /correo registrado/);
});

test('responsable estricto nunca usa el creador como destinatario alternativo', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../controllers/meetingMinuteController.js'), 'utf8');
  const code = source.slice(source.indexOf('const resolveMinutePrimaryResponsible ='), source.indexOf('const resolveMinuteResponsibleEmails ='));
  let creatorLookups = 0;
  const resolve = vm.runInNewContext(`${code}\nresolveMinutePrimaryResponsible`, {
    formatPersonName: (s) => s,
    clean: (s) => String(s || '').trim(),
    User: {
      findOne: async () => null,
      findByPk: async () => { creatorLookups++; return { nombre: 'Creador', email: 'creador@example.com' }; }
    }
  });
  assert.equal(await resolve({ created_by: 1, content: { responsable_document: '123' } }, { allowCreatorFallback: false }), null);
  assert.equal(creatorLookups, 0);
  const primary = await resolve({ created_by: 1, content: { responsables_data: [
    { email: 'secundario@example.com' }, { email: 'principal@example.com', is_primary: true }
  ] } }, { allowCreatorFallback: false });
  assert.equal(primary.email, 'principal@example.com');
  const legacy = await resolve({ content: { responsable_email: 'responsable@example.com' } }, { allowCreatorFallback: false });
  assert.equal(legacy.email, 'responsable@example.com');
  const creator = await resolve({ created_by: 1, content: {} });
  assert.equal(creator.email, 'creador@example.com');
});
