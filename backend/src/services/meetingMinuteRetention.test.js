const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { expirationDate, retentionCondition } = require('./meetingMinuteRetention');
const DAY = 86400000;

test('vigencia original y reactivada vencen en el límite sin alterar la creación', () => {
  const minute = { created_at: '2026-01-01T00:00:00.000Z', content: {} };
  assert.equal(expirationDate(minute, 30 * DAY).toISOString(), '2026-01-31T00:00:00.000Z');
  minute.content._reactivation = { expires_at: '2026-12-31T00:00:00.000Z' };
  assert.equal(expirationDate(minute, 30 * DAY).toISOString(), '2026-12-31T00:00:00.000Z');
  assert.equal(minute.created_at, '2026-01-01T00:00:00.000Z');
  const sql = retentionCondition({ literal: s => s }, 30 * DAY, true);
  assert.match(sql, /_reactivation/);
  assert.match(sql, /> NOW\(\)/);
  assert.match(retentionCondition({ literal: s => s }, 30 * DAY, false), /<= NOW\(\)/);
});

function fixture(admin = true, overrides = {}, mailResult = { success: true }, otherRows = []) {
  const source = fs.readFileSync(path.join(__dirname, '../controllers/meetingMinuteController.js'), 'utf8');
  const code = source.slice(source.indexOf('const reactivateArchivedMinute ='), source.indexOf('const permanentlyDeleteArchivedMinute ='));
  const mails = [];
  const row = { id: 1, code: 'ACTA-2026-123', created_at: '2026-01-01', deleted_at: new Date(), status: 'signing', content: { titulo: 'Prueba' }, ...overrides };
  const rows = [row, ...otherRows];
  rows.forEach(minute => { minute.update = async patch => Object.assign(minute, patch); });
  const handler = vm.runInNewContext(`${code}\nreactivateArchivedMinute`, {
    wrap: fn => fn, isAdmin: () => admin, isGeneralAdmin: () => false,
    sequelize: { transaction: fn => fn({ LOCK: { UPDATE: 'UPDATE' } }) },
    DigitalMeetingMinute: { findByPk: async id => rows.find(minute => String(minute.id) === String(id)) },
    minuteExpirationDate: m => expirationDate(m, 30 * DAY),
    resolveMinutePrimaryResponsible: async () => ({ name: 'Responsable', email: 'responsable@example.com' }),
    clean: s => String(s || ''), escapeHtml: s => s,
    renderInstitutionalTemplate: options => options.introHtml,
    sendInstitutionalEmail: async options => {
      mails.push(options);
      if (mailResult instanceof Error) throw mailResult;
      return mailResult;
    },
    console: { warn() {} },
    addRetentionMetadata: m => m
  });
  return { row, handler, mails };
}

test('solo administrador reactiva; restaura visibilidad por 30 días y conserva estado, contenido y creación', async () => {
  const denied = fixture(false);
  await assert.rejects(denied.handler({ user: { id: 9 }, params: { id: 1 } }, {}), e => e.statusCode === 403);
  assert.equal(denied.row.content._reactivation, undefined);
  const { row, handler } = fixture();
  const before = Date.now();
  let response;
  await handler({ user: { id: 9 }, params: { id: 1 } }, { json: r => { response = r; } });
  assert.equal(response.success, true);
  assert.equal(row.deleted_at, null);
  assert.equal(row.created_at, '2026-01-01');
  assert.equal(row.status, 'signing');
  assert.equal(row.content.titulo, 'Prueba');
  assert.equal(row.content._reactivation.activated_by, 9);
  assert.ok(Date.parse(row.content._reactivation.expires_at) >= before + 30 * DAY);
  await assert.rejects(handler({ user: { id: 9 }, params: { id: 1 } }, {}), e => e.statusCode === 409);
});

test('reactivar un acta no habilita otras del mismo responsable ni impide reactivarlas después', async () => {
  const otherArchived = {
    id: 2, code: 'ACTA-2026-456', created_at: '2026-01-01', deleted_at: null,
    status: 'draft', content: { titulo: 'Otra acta', responsable_document: '123' }
  };
  const active = {
    id: 3, code: 'ACTA-2026-789', created_at: new Date().toISOString(), deleted_at: null,
    status: 'signing', content: { titulo: 'Acta activa', responsable_document: '123' }
  };
  const otherSnapshot = JSON.stringify(otherArchived);
  const activeSnapshot = JSON.stringify(active);
  const { row, handler, mails } = fixture(true, {
    content: { titulo: 'Acta elegida', responsable_document: '123' }
  }, { success: true }, [otherArchived, active]);
  const invoke = id => handler({ user: { id: 9 }, params: { id } }, { json() {} });
  await invoke(1);
  assert.ok(expirationDate(row, 30 * DAY).getTime() > Date.now());
  assert.equal(JSON.stringify(otherArchived), otherSnapshot);
  assert.equal(JSON.stringify(active), activeSnapshot);
  assert.ok(expirationDate(otherArchived, 30 * DAY).getTime() < Date.now());
  const chosenSnapshot = JSON.stringify(row);
  await invoke(2);
  assert.ok(expirationDate(otherArchived, 30 * DAY).getTime() > Date.now());
  assert.equal(JSON.stringify(row), chosenSnapshot);
  assert.equal(JSON.stringify(active), activeSnapshot);
  assert.equal(mails.length, 2);
  assert.match(mails[0].subject, /ACTA-2026-123/);
  assert.match(mails[1].subject, /ACTA-2026-456/);
  await assert.rejects(invoke(3), error => error.statusCode === 409);
  assert.equal(mails.length, 2);
});

test('notifica únicamente al responsable con el acta, su disponibilidad y fecha límite', async () => {
  const { handler, mails } = fixture();
  let response;
  await handler({ user: { id: 9 }, params: { id: 1 } }, { json: r => { response = r; } });
  assert.equal(response.notification_sent, true);
  assert.match(response.message, /ACTA-2026-123/);
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to, 'responsable@example.com');
  assert.equal(mails[0].cc, undefined);
  assert.equal(mails[0].bcc, undefined);
  assert.match(mails[0].text, /En atención a su solicitud/);
  assert.match(mails[0].text, /ACTA-2026-123 · Prueba/);
  assert.match(mails[0].text, /30 días, hasta el/);
  assert.match(mails[0].text, /Mis actas/);
  assert.match(mails[0].html, /En atención a su solicitud/);
});

test('fallos y correos suprimidos se informan sin perder la reactivación', async () => {
  for (const result of [{ success: false }, { success: true, suppressed: true }, new Error('SMTP no disponible')]) {
    const { row, handler } = fixture(true, {}, result);
    let response;
    await handler({ user: { id: 9 }, params: { id: 1 } }, { json: r => { response = r; } });
    assert.equal(response.success, true);
    assert.equal(response.notification_sent, false);
    assert.match(response.message, /No fue posible enviar el correo/);
    assert.equal(row.deleted_at, null);
    assert.ok(row.content._reactivation.expires_at);
  }
});
