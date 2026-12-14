const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/jwt');
const secret = crypto.createHmac('sha256', jwtSecret).update('siac:minute-account-signing:v1').digest('hex');
const issue = (minute, participant) => jwt.sign({
  minuteId: minute.id, participantId: participant.id, userId: participant.user_id,
  publication: minute.public_token_hash, contentHash: minute.content_hash
}, secret, { algorithm: 'HS256', audience: 'minute-account-signing', expiresIn: '15m' });
const verify = token => {
  try { return jwt.verify(token, secret, { algorithms: ['HS256'], audience: 'minute-account-signing' }); }
  catch (_) { return null; }
};
module.exports = { issue, verify };
