const test = require('node:test');
const assert = require('node:assert/strict');
const { sendPlanningError } = require('./strategicPlanningPublicError');
const response = () => ({ status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });

test('internal database messages, paths and error payloads never reach the browser', () => {
  for (const statusCode of [undefined, 500, 503]) {
    const res = response();
    sendPlanningError(res, { statusCode, message: 'SQL database private path password', data: { secret: 'private' }, stack: 'internal trace' });
    assert.ok(res.code >= 500);
    assert.ok(!JSON.stringify(res.body).includes('private'));
    assert.equal(res.body.data, undefined);
    assert.equal(res.body.stack, undefined);
  }
});
test('expected validation messages and plan replacement identifiers are preserved', () => {
  const res = response();
  sendPlanningError(res, { statusCode: 409, message: 'Actualice el plan.', data: { replacement_plan_id: 'new-id' } });
  assert.equal(res.code, 409);
  assert.equal(res.body.message, 'Actualice el plan.');
  assert.equal(res.body.data.replacement_plan_id, 'new-id');
});
