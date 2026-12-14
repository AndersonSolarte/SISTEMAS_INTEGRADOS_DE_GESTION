const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/jwt');
const signing = require('./minuteAccountSigning');

test('account links bind the exact publication, content, user and participant without replacing email invitations', () => {
  const token = signing.issue({ id: 'minute', public_token_hash: 'publication', content_hash: 'content' }, { id: 'participant', user_id: 42 });
  const claims = signing.verify(token);
  assert.equal(claims.minuteId, 'minute');
  assert.equal(claims.participantId, 'participant');
  assert.equal(claims.userId, 42);
  assert.equal(claims.publication, 'publication');
  assert.equal(claims.contentHash, 'content');
  assert.equal(claims.exp - claims.iat, 900);
  assert.equal(signing.verify(`${token}tampered`), null);
  assert.equal(signing.verify('email-invitation-token'), null);
  assert.throws(() => jwt.verify(token, jwtSecret));
});

test('the account endpoint rejects other participants, signed and unpublished minutes', async () => {
  const { StrategicMinuteVersion: Minute, StrategicMeetingParticipant: Participant, StrategicMinuteSignature: Signature } = require('../models');
  const { accountMinuteSigning } = require('../controllers/strategicPlanningController');
  const originals = [Minute.findByPk, Participant.findOne, Signature.count];
  const minute = { id: 'minute', meeting_id: 'meeting', status: 'signing', token_expires_at: new Date(Date.now() + 60000), public_token_hash: 'publication', content_hash: 'hash' };
  let participant = { id: 'participant', user_id: 42, status: 'invited' };
  Minute.findByPk = async () => minute;
  Participant.findOne = async ({ where }) => { assert.equal(where.user_id, 42); assert.equal(where.signature_required, true); return participant; };
  Signature.count = async () => 0;
  const invoke = () => new Promise(resolve => {
    let statusCode = 200;
    accountMinuteSigning({ params: { minuteId: 'minute' }, user: { id: 42 } }, {
      set() {}, status(code) { statusCode = code; return this; },
      json: body => resolve({ ...body, statusCode })
    }, error => resolve(error));
  });
  try {
    const success = await invoke();
    assert.match(success.data.signing_path, /^\/firmar-acta\//);
    participant = null;
    assert.equal((await invoke()).statusCode, 403);
    participant = { status: 'signed' };
    assert.equal((await invoke()).statusCode, 409);
    minute.status = 'draft';
    assert.equal((await invoke()).statusCode, 409);
    minute.status = 'signing'; minute.token_expires_at = new Date(0);
    assert.equal((await invoke()).statusCode, 409);
  } finally { [Minute.findByPk, Participant.findOne, Signature.count] = originals; }
});
