const { test } = require('node:test');
const assert = require('node:assert/strict');
const { minuteKind, periodForKind, monitoringSummary } = require('./actionPlanMinuteKind');

const periods = [{ id: 'p1', code: 'S1', position: 1 }, { id: 'p2', code: 'S2', position: 2 }];
const context = { action_plan: '2027-R76', term: 2027, responsible_area: 'Área de prueba' };
const item = {
  code: '2027-R76-001', activity: 'Actividad de prueba', indicator: 'Indicador', target: '100%',
  custom_values: { observations_s1: 'Importado S1', observations_s2: 'Importado S2' },
  monitoringResults: [{ monitoring_period_id: 'p1', physical_progress: 35, observations: 'Observación S1' },
    { monitoring_period_id: 'p2', physical_progress: 65, observations: 'Observación S2' }]
};

test('concertation remains the default; unsupported types cannot select another document format', () => {
  assert.equal(minuteKind(), 'formulation');
  assert.equal(periodForKind(periods, 'formulation'), null);
  assert.throws(() => minuteKind('council'), { statusCode: 422 });
});
test('resolves S1 and S2 by code rather than array order, rejects missing or ambiguous cuts', () => {
  assert.equal(periodForKind([...periods].reverse(), 'monitoring_s1').id, 'p1');
  assert.equal(periodForKind(periods, 'monitoring_s2').id, 'p2');
  assert.throws(() => periodForKind([], 'monitoring_s1'), { statusCode: 422 });
  assert.throws(() => periodForKind([...periods, { id: 'duplicate', code: 'S1' }], 'monitoring_s1'), { statusCode: 422 });
});
test('follow-up 1 only includes S1 observations and progress for the selected annual plan', () => {
  const summary = monitoringSummary(context, [item], periods[0], 'monitoring_s1');
  assert.match(summary.objective, /2027-R76/);
  assert.match(summary.development, /Observación S1/);
  assert.match(summary.development, /35%/);
  assert.doesNotMatch(summary.development, /Observación S2|Avance S2:|Importado/);
  assert.equal(summary.monitoring_period_id, 'p1');
});
test('follow-up 2 includes both progress cuts, only S2 observations, and every activity', () => {
  const items = Array.from({ length: 26 }, (_, i) => ({ ...item, code: `2027-R76-${i + 1}` }));
  const summary = monitoringSummary(context, items, periods[1], 'monitoring_s2', null, periods);
  assert.match(summary.development, /Observación S2/);
  assert.match(summary.development, /65%/);
  assert.match(summary.development, /35%/);
  assert.match(summary.development, /Cumplimiento acumulado \(S1 \+ S2\):<\/strong> 100%/);
  assert.doesNotMatch(summary.development, /Observación S1/);
  assert.match(summary.development, /2027-R76-26/);
  assert.equal(summary.activities_analyzed, 26);
});
test('official period observations take precedence, including intentionally blank observations', () => {
  const edited = { ...item, custom_values: { ...item.custom_values, official_observations: { p1: { text: 'Concepto oficial S1' } } } };
  assert.match(monitoringSummary(context, [edited], periods[0], 'monitoring_s1').development, /Concepto oficial S1/);
  edited.custom_values.official_observations.p1.text = '';
  const blank = monitoringSummary(context, [edited], periods[0], 'monitoring_s1');
  assert.match(blank.development, /Sin observaciones registradas/);
  assert.doesNotMatch(blank.development, /Observación S1|Importado S1/);
});
test('an empty live observation never restores imported text; absent results use the selected imported cut', () => {
  const edited = { ...item, monitoringResults: [{ monitoring_period_id: 'p1', observations: '', physical_progress: 0 }] };
  const blank = monitoringSummary(context, [edited], periods[0], 'monitoring_s1');
  assert.match(blank.development, /Avance S1:<\/strong> 0%/);
  assert.doesNotMatch(blank.development, /Importado S1/);
  const imported = monitoringSummary(context, [{ ...item, monitoringResults: [] }], periods[1], 'monitoring_s2');
  assert.match(imported.development, /Importado S2/);
  assert.match(imported.development, /Sin valoración registrada/);
  assert.doesNotMatch(imported.development, /Importado S1/);
});
