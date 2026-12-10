const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');
const { sqlInjectionGuard, payloadShapeGuard } = require('./security');

const text = '<h3>Actividad 2026-R36-001</h3>' + '<p><strong>Observaciones:</strong> Seguimiento institucional con revisión de evidencias y avance registrado.</p>'.repeat(250);
const guard = (method, url, body, extra = {}) => {
  let status, response, passed = false;
  sqlInjectionGuard({ method, originalUrl: url, query: {}, params: {}, body, ...extra }, {
    status(value) { status = value; return this; }, json(value) { response = value; }
  }, () => { passed = true; });
  return { status, response, passed };
};
const requests = [
  ['POST', '/api/strategic-planning/action-plans/plan-id/meetings', { objective: text, development: text, conclusions: text, commitments: [text] }],
  ['PUT', '/api/strategic-planning/meetings/meeting-id', { objective: text, development: text, conclusions: text, commitments: [text] }],
  ['POST', '/api/strategic-planning/meetings/meeting-id/minutes', { content: { objetivo: [text], desarrollo: [text], conclusiones: [text] } }],
  ['PATCH', '/api/meeting-minutes/action-plan-drafts/meeting-id', { changes: { objective: text, development: text, commitments: [text] } }]
];

test('permits complete generated acta text above the generic 8000-character limit on all action-plan save paths', () => {
  assert(text.length > 8000);
  for (const [method, url, body] of requests) assert.equal(guard(method, url, body).passed, true, url);
});

test('keeps ordinary limits on titles, arbitrary fields, query strings, unrelated routes and incorrect HTTP methods', () => {
  for (const [method, url, body, extra] of [
    ['PUT', '/api/strategic-planning/meetings/id', { title: text }],
    ['PUT', '/api/strategic-planning/meetings/id', { custom: { development: text } }],
    ['POST', '/api/strategic-planning/action-plans/id/items', { development: text }],
    ['POST', '/api/strategic-planning/meetings/id', { development: text }],
    ['PUT', '/api/strategic-planning/meetings/id', {}, { query: { development: text } }],
    ['PATCH', '/api/meeting-minutes/action-plan-drafts/id', { changes: { title: text } }]
  ]) assert.equal(guard(method, url, body, extra).status, 413, `${method} ${url}`);
});

test('document fields remain bounded in UTF-8 bytes and retain the existing input checks', () => {
  assert.equal(guard('PUT', '/api/strategic-planning/meetings/id', { development: 'á'.repeat(270000) }).status, 413);
  const tooLong = guard('POST', '/api/strategic-planning/meetings/id/minutes', { content: { desarrollo: ['x'.repeat(512 * 1024 + 1)] } });
  assert.equal(tooLong.status, 413);
  assert.match(tooLong.response.message, /512 KB/);
  assert.equal(guard('PUT', '/api/strategic-planning/meetings/id', { development: 'DROP TABLE users' }).status, 400);
});

test('HTTP create, autosave, version creation for signatures and shared editing preserve long HTML without truncation', async () => {
  const app = express();
  app.use(express.json({ limit: '3mb' }), payloadShapeGuard, sqlInjectionGuard);
  app.use((_req, res) => res.json({ hash: crypto.createHash('sha256').update(JSON.stringify(_req.body)).digest('hex') }));
  const server = await new Promise((resolve) => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  try {
    for (const [method, url, body] of requests) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      assert.equal(response.status, 200, url);
      const data = await response.json();
      assert.equal(data.hash, crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex'));
    }
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
