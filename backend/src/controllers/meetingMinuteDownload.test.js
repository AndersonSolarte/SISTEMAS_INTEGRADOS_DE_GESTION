const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { validateHeaderValue } = require('node:http');

test('descarga PDF con comillas tipográficas, raya, emoji y fecha con barras', async () => {
  const source = fs.readFileSync(path.join(__dirname, 'meetingMinuteController.js'), 'utf8');
  const handler = source.slice(source.indexOf('const downloadPdf = wrap('), source.indexOf('const sendFinalMinute = wrap('));
  const headers = {};
  const minute = { content: { titulo: 'Reunión “Académica” — revisión 📋', fecha: '07/12/2026' } };
  const pdf = Buffer.from('%PDF-test');
  const downloadPdf = vm.runInNewContext(`${handler}\ndownloadPdf`, {
    wrap: (fn) => fn,
    DigitalMeetingMinute: { findByPk: async () => minute },
    DigitalMeetingParticipant: {}, DigitalMeetingSignature: {}, Documento: {},
    canAccessMinuteFullSignatures: async () => true,
    buildSignedMinutePdfBuffer: async () => pdf
  });
  let sent;
  await downloadPdf({ params: { id: 1 }, query: {}, user: {} }, {
    setHeader: (name, value) => { validateHeaderValue(name, value); headers[name] = value; },
    send: (buffer) => { sent = buffer; }
  });
  assert.equal(sent, pdf);
  assert.equal(headers['Content-Type'], 'application/pdf');
  assert.match(headers['Content-Disposition'], /filename="ACTA-07-12-2026/);
  assert.ok(headers['Content-Disposition'].includes(encodeURIComponent(minute.content.titulo)));
});
