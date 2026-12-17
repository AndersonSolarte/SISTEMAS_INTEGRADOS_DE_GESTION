const test = require('node:test');
const assert = require('node:assert/strict');
const { afterAnnualCommit, createAnnualRealtimeDispatcher } = require('./annualActionPlanRealtime');

test('projection waits for the real outer commit; rollback and automatic copies never trigger another copy', () => {
  const commits = [];
  const calls = [];
  const outer = { afterCommit: callback => commits.push(callback) };
  const nested = { parent: outer, afterCommit: () => assert.fail('A savepoint must not trigger a projection') };
  afterAnnualCommit('plan', { transaction: nested }, id => calls.push(id));
  assert.deepEqual(calls, []);
  assert.equal(commits.length, 1);
  commits.pop()();
  assert.deepEqual(calls, ['plan']);
  afterAnnualCommit('rolled-back', { transaction: outer }, id => calls.push(id));
  commits.length = 0; // Rollback does not execute afterCommit callbacks.
  afterAnnualCommit('automatic-copy', { annualCarryForward: true, transaction: outer }, id => calls.push(id));
  assert.deepEqual(calls, ['plan']);
  assert.equal(commits.length, 0);
  afterAnnualCommit('autocommit', {}, id => calls.push(id));
  assert.deepEqual(calls, ['plan', 'autocommit']);
});

test('immediate projection coalesces import events, isolates plans and retains edits made during a running copy', async () => {
  const queue = new Map();
  const calls = [];
  let nextId = 0;
  let finish;
  const dispatcher = createAnnualRealtimeDispatcher({
    schedule: callback => { const id = ++nextId; queue.set(id, callback); return id; },
    cancel: id => queue.delete(id),
    synchronize: async id => { calls.push(id); if (calls.length === 1) await new Promise(resolve => { finish = resolve; }); }
  });
  dispatcher.request('A');
  dispatcher.request('A');
  assert.equal(queue.size, 1);
  const callback = queue.values().next().value;
  queue.clear();
  const inFlight = callback();
  dispatcher.request('A');
  dispatcher.request('B');
  finish(); await inFlight;
  assert.equal(queue.size, 2);
  const remaining = [...queue.values()]; queue.clear();
  for (const run of remaining) await run();
  assert.deepEqual(calls, ['A', 'B', 'A']);
});

test('immediate-copy errors do not fail the committed save and remain available to periodic recovery', async () => {
  let run;
  const errors = [];
  const dispatcher = createAnnualRealtimeDispatcher({ schedule: callback => { run = callback; },
    synchronize: async () => { throw new Error('temporary database failure'); }, onError: (...args) => errors.push(args) });
  dispatcher.request('A');
  await run();
  assert.match(errors[0][1], /temporary database failure/);
});
