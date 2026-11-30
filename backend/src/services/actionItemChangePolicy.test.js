const test = require('node:test');
const assert = require('node:assert/strict');
const policy = require('./actionItemChangePolicy');
const item = { code: '2026-R74-001', activity: 'Original', target: '10', version: 1, custom_values: { activity: 'Original', official_observations: { S1: 'Keep' }, legacy_plan_accion_id: 123, indicators_progress: { resultado: 50 }, progress_s1: 10, total_progress: 50 } };

test('only planning can approve; ordinary users cannot edit proposals', () => {
  for (const role of ['administrador', 'consulta', 'planeacion_estrategica']) assert.throws(() => policy.assertReviewer({ role }), { statusCode: 403 });
  policy.assertReviewer({ role: 'planeacion_efectividad' });
  assert.throws(() => policy.assertEditor({ role: 'consulta' }), { statusCode: 403 });
});
test('snapshots do not include provenance, observations or progress', () => {
  const snapshot = policy.snapshot(item);
  assert.deepEqual(snapshot.custom_values, { activity: 'Original' });
  assert.equal(snapshot.version, undefined);
});
test('differences retain before, after and dynamic field labels', () => {
  const before = policy.snapshot(item), after = policy.snapshot({ ...item, activity: 'Proposed', custom_values: { ...item.custom_values, policy: 'New' } });
  assert.deepEqual(policy.differences(before, after, [{ key: 'policy', label: 'Política institucional' }]).map(change => [change.label, change.before, change.after]), [['Actividad', 'Original', 'Proposed'], ['Política institucional', null, 'New']]);
});
test('approval preserves newer monitoring information outside editable fields', () => {
  const before = policy.snapshot(item), after = { ...before, activity: 'Final' };
  const payload = policy.approvalPayload({ base_version: 1, base_snapshot: before, proposed_snapshot: after }, { ...item, custom_values: { ...item.custom_values, indicators_progress: { resultado: 90 } } });
  assert.equal(payload.activity, 'Final');
  assert.deepEqual(payload.custom_values.indicators_progress, { resultado: 90 });
  assert.deepEqual(payload.custom_values.official_observations, { S1: 'Keep' });
});
test('official and pending version conflicts are rejected instead of overwritten', () => {
  const snapshot = policy.snapshot(item), request = { revision: 2, status: 'pending', base_version: 1, base_snapshot: snapshot, proposed_snapshot: { ...snapshot, activity: 'Final' } };
  assert.throws(() => policy.assertRevision(request, 1), { statusCode: 409 });
  assert.throws(() => policy.assertRevision({ ...request, status: 'approved' }, 2), { statusCode: 409 });
  assert.throws(() => policy.approvalPayload(request, { ...item, version: 2 }), { statusCode: 409 });
  assert.throws(() => policy.approvalPayload(request, { ...item, activity: 'Concurrent' }), { statusCode: 409 });
});
test('structurally identical custom objects do not create fake differences', () => {
  const before = policy.snapshot({ ...item, custom_values: { options: { a: 1, b: 2 } } });
  const after = policy.snapshot({ ...item, custom_values: { options: { b: 2, a: 1 } } });
  assert.deepEqual(policy.differences(before, after), []);
});
test('commas, leading/trailing spaces and repeated spaces are exact text changes', () => {
  const before = policy.snapshot(item);
  for (const activity of ['Original,', 'Original ', ' Original', 'Original  text']) {
    const changes = policy.differences(before, { ...before, activity });
    assert.equal(changes.length, 1);
    assert.equal(changes[0].after, activity);
  }
});
test('reports contain each changed field once without repeating its stored alias', () => {
  const changes = [{ key: 'activity', label: 'Actividad', before: 'Original', after: 'Original, ' },
    { key: 'custom_values.activity', label: 'Actividad', before: 'Original', after: 'Original, ' }];
  assert.deepEqual(policy.reportableChanges(changes), [changes[0]]);
});
