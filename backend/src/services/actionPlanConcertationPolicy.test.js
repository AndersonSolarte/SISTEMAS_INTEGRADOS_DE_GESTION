const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isConcertationMeeting, latestConcertationMeeting } = require('./actionPlanConcertationPolicy');
test('only concertation is an enabling minute, regardless of title, status or signatures', () => {
  for (const type of ['monitoring_s1', 'monitoring_s2', 'monitoring']) {
    assert.equal(isConcertationMeeting({ type, title: 'Concertación', status: 'formalized' }), false);
  }
  assert.equal(isConcertationMeeting({ type: 'formulation' }), true);
  assert.equal(isConcertationMeeting({ type: 'concertation' }), true);
  assert.equal(isConcertationMeeting({}), true);
  assert.equal(isConcertationMeeting({ monitoring_period_id: 's1' }), false);
});
test('newer signed follow-ups never replace the concertation minute used for activation and review', () => {
  const concertation = { id: 'concertation', type: 'formulation', starts_at: '2028-01-01', status: 'formalized' };
  const followups = [{ id: 's1', type: 'monitoring_s1', starts_at: '2028-07-31', status: 'formalized' }, { id: 's2', type: 'monitoring_s2', starts_at: '2028-12-31', status: 'formalized' }];
  assert.equal(latestConcertationMeeting([...followups, concertation]).id, 'concertation');
  assert.equal(latestConcertationMeeting(followups), null);
});
