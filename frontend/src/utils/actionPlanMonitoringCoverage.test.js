import { actionPlanMonitoringCoverage as coverage } from './actionPlanMonitoringCoverage';
const periods = [{ id: 's1', code: 'S1', position: 1 }, { id: 's2', code: 'S2', position: 2 }];
const item = { indicator: 'Indicador', monitoringResults: [{ monitoring_period_id: 's1', physical_progress: 0 }, { monitoring_period_id: 's2', physical_progress: 40 }] };
test('registered zero and partial progress complete monitoring without implying full goal achievement', () => {
  expect(coverage([item], periods)).toEqual({ expected: 2, recorded: 2, completedActivities: 1, secondPeriodRecorded: 1, pending: [], percent: 100, complete: true });
});
test('S1 alone never qualifies as a second follow-up while a saved zero in S2 counts as a record', () => {
  expect(coverage([item], [periods[0]])).toMatchObject({ complete: true, secondPeriodRecorded: 0 });
  const zero = { indicator: 'Indicador', monitoringResults: [{ monitoring_period_id: 's2', physical_progress: 0 }] };
  expect(coverage([zero], [periods[1]])).toMatchObject({ complete: true, secondPeriodRecorded: 1 });
});
test('blank, null, missing, invalid values and unconfigured periods never trigger recognition', () => {
  for (const physical_progress of [null, undefined, '', ' ', 'invalid']) {
    expect(coverage([{ indicator: 'Indicador', monitoringResults: [{ monitoring_period_id: 's1', physical_progress }] }], periods).complete).toBe(false);
  }
  expect(coverage([], periods).complete).toBe(false);
  expect(coverage([item], []).complete).toBe(false);
});
test('explicit missing indicator values remain pending even when the activity has an aggregate', () => {
  const multi = { ...item, custom_values: { indicadorResultado: 'Gestión', indicadorLogro: 'Logro', monitoring_indicators: { s1: { resultado: { progress: 0 } }, s2: { resultado: { progress: 20 }, logro: { progress: 50 } } } } };
  multi.custom_values.monitoring_indicators.s1.logro = { progress: null };
  expect(coverage([multi], periods)).toMatchObject({ expected: 4, recorded: 3, complete: false });
  multi.custom_values.monitoring_indicators.s1.logro = { progress: 0 };
  expect(coverage([multi], periods).complete).toBe(true);
});
test('matches legacy table fallback when all activities have saved progress, including zero, without separate indicator rows', () => {
  const legacy = { ...item, custom_values: { indicadorResultado: 'Gestión', indicadorLogro: 'Logro', monitoring_indicators: { s1: { resultado: { progress: 50 } } } } };
  expect(coverage([legacy], periods)).toMatchObject({ expected: 4, recorded: 4, complete: true, pending: [] });
  expect(coverage([{ ...legacy, monitoringResults: [] }], periods)).toMatchObject({ recorded: 1, complete: false });
});
test('uses only applicable cuts and ignores deleted activities', () => {
  expect(coverage([item, { deleted_at: '2026-12-01' }], periods, (_, period) => period.id === 's2')).toMatchObject({ expected: 1, recorded: 1, complete: true });
});
test('recognizes legacy indicator keys and identifies the exact missing valuation', () => {
  const configured = { code: '2026-R74-001', custom_values: { indicadorResultado: 'Gestión', indicadorLogro: 'Logro', monitoring_indicators: { s1: { Resultado: { progress: 0 }, Logro: { progress: 50 } } } } };
  expect(coverage([configured], [{ id: 's1', code: 'S1' }])).toMatchObject({ complete: true, recorded: 2, pending: [] });
  configured.custom_values.monitoring_indicators.s1.Logro.progress = null;
  expect(coverage([configured], [{ id: 's1', code: 'S1' }]).pending).toEqual(['2026-R74-001 · Logro · S1']);
});
