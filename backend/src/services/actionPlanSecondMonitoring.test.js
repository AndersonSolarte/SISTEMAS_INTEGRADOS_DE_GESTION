const { test } = require('node:test');
const assert = require('node:assert/strict');
const { monitoringRecords, monitoringSummary } = require('./actionPlanMinuteKind');
const { generateMonitoringMinute } = require('./actionPlanMonitoringWriting');
const periods = [{ id: '2028-s1', code: 'S1' }, { id: '2028-s2', code: 'S2' }];
const context = { action_plan: '2028-R76', term: 2028 };
const item = (s1, s2) => ({ code: '2028-R76-001', activity: 'Actividad de prueba', monitoringResults: [
  { monitoring_period_id: periods[0].id, physical_progress: s1, observations: 'NO INCLUIR OBSERVACION S1' },
  { monitoring_period_id: periods[1].id, physical_progress: s2, observations: 'Observación de cierre S2' },
  { monitoring_period_id: '2027-s1', physical_progress: 999, observations: 'OTRA VIGENCIA' }
] });

test('second monitoring adds S1+S2, preserves overachievement and decimal precision, including zero', () => {
  for (const [s1, s2, expected] of [[50, 50, 100], [100, 0, 100], [30, 20, 50], [0, 0, 0], [80, 40, 120], ['25.25', '74.75', 100], [0.1, 0.2, 0.3]]) {
    const record = monitoringRecords([item(s1, s2)], periods[1], 'monitoring_s2', periods)[0];
    assert.equal(record.accumulated_progress, expected);
    assert.deepEqual(record.missing_cuts, []);
    const result = monitoringSummary(context, [item(s1, s2)], periods[1], 'monitoring_s2', null, periods);
    assert.match(result.development, new RegExp(`Cumplimiento acumulado \\(S1 \\+ S2\\):<\\/strong> ${String(expected).replace('.', '\\.')}%`));
    assert.doesNotMatch(result.development, /NO INCLUIR OBSERVACION S1|OTRA VIGENCIA/);
    assert.match(result.development, /Observación de cierre S2/);
  }
});
test('50% in each cut is narrated as complete quantitative accumulation, not 50% fulfillment', () => {
  const result = monitoringSummary(context, [item(50, 50)], periods[1], 'monitoring_s2', null, periods);
  assert.match(result.development, /seguimiento 1 se registró un avance del 50% y en el seguimiento 2 un 50% adicional/);
  assert.match(result.development, /alcanza el 100% de cumplimiento cuantitativo acumulado/);
  assert.match(result.conclusions, /Alcanzan o superan el 100% cuantitativo: 2028-R76-001/);
  assert.match(monitoringSummary(context, [item(80, 40)], periods[1], 'monitoring_s2', null, periods).development, /sobrecumplimiento/);
});
test('missing first-cut data is not silently converted to zero or declared completed', () => {
  const incomplete = item(null, 100);
  const record = monitoringRecords([incomplete], periods[1], 'monitoring_s2', periods)[0];
  assert.equal(record.s1_progress, null);
  assert.equal(record.accumulated_progress, 100);
  assert.deepEqual(record.missing_cuts, ['S1']);
  const summary = monitoringSummary(context, [incomplete], periods[1], 'monitoring_s2', null, periods);
  assert.match(summary.development, /La valoración del primer seguimiento se encuentra pendiente de registro/);
  assert.doesNotMatch(summary.conclusions, /Alcanzan o superan/);
  const legacy = { ...item(null, null), monitoringResults: [], custom_values: { progress_s1: 40, progress_s2: 60, observations_s2: 'Cierre importado' } };
  assert.equal(monitoringRecords([legacy], periods[1], 'monitoring_s2', periods)[0].accumulated_progress, 100);
});
test('AI receives computed totals and only S2 observations; S1 minutes remain independent', async () => {
  const originalFetch = global.fetch, originalKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-key';
  global.fetch = async (_url, options) => {
    const request = JSON.parse(options.body), input = JSON.parse(request.input);
    assert.equal(input.activities[0].s1_progress, 50);
    assert.equal(input.activities[0].s2_progress, 50);
    assert.equal(input.activities[0].accumulated_progress, 100);
    assert.doesNotMatch(request.input, /NO INCLUIR OBSERVACION S1|OTRA VIGENCIA/);
    assert.match(request.instructions, /no uses solo el porcentaje del segundo corte/);
    return { ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Revisar el cumplimiento acumulado.', activities: [{ code: '2028-R76-001', analysis: 'El acumulado de los dos cortes es del 100%.' }], conclusions: ['Se registra cumplimiento cuantitativo del 100%.'], commitments: ['Validar los soportes del cierre registrado.'] }) }) };
  };
  try {
    const result = await generateMonitoringMinute({ context, items: [item(50, 50)], period: periods[1], kind: 'monitoring_s2', periods });
    assert.equal(result.writing_mode, 'ai');
    assert.match(result.development, /100%/);
    const s1 = monitoringSummary(context, [item(50, 50)], periods[0], 'monitoring_s1', null, periods);
    assert.doesNotMatch(s1.development, /Cumplimiento acumulado|Avance S2/);
  } finally { global.fetch = originalFetch; if (originalKey === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = originalKey; }
});

test('S1 recognizes 100% and overachievement as reached in the first monitoring', () => {
  for (const progress of [100, 120]) {
    const summary = monitoringSummary(context, [item(progress, 0)], periods[0], 'monitoring_s1', null, periods);
    assert.match(summary.development, /La actividad cumplió el 100% cuantitativo en el seguimiento 1/);
    assert.match(summary.conclusions, /Cumplieron o superaron el 100% cuantitativo durante S1: 2028-R76-001/);
    assert.equal(monitoringRecords([item(progress, 0)], periods[0], 'monitoring_s1', periods)[0].completion_stage, 's1');
  }
});
test('S2 distinguishes previously completed activity from one completed during the second cut', () => {
  const previous = monitoringSummary(context, [item(100, 0)], periods[1], 'monitoring_s2', null, periods);
  assert.match(previous.development, /alcanzó el 100% de cumplimiento cuantitativo durante el primer seguimiento/);
  assert.match(previous.development, /Al segundo corte, se mantiene el cumplimiento registrado en el primer seguimiento/);
  assert.match(previous.conclusions, /alcanzaron el 100% de cumplimiento cuantitativo durante el primer seguimiento/);
  assert.doesNotMatch(previous.development, /cumplimiento se alcanza durante el segundo/);
  const atClose = monitoringSummary(context, [item(50, 50)], periods[1], 'monitoring_s2', null, periods);
  assert.match(atClose.development, /cumplimiento se alcanza durante el segundo seguimiento/);
  assert.match(atClose.conclusions, /Alcanzaron el cumplimiento con la suma S1 \+ S2/);
  const notRegistered = monitoringSummary(context, [item(100, null)], periods[1], 'monitoring_s2', null, periods);
  assert.match(notRegistered.development, /se encuentra pendiente el registro de la valoración correspondiente al segundo corte/);
  assert.match(notRegistered.conclusions, /alcanzaron el 100% de cumplimiento cuantitativo durante el primer seguimiento/);
});
test('partial, zero and additional overachievement are described without restarting a completed activity', () => {
  const partial = monitoringSummary(context, [item(50, 0)], periods[1], 'monitoring_s2', null, periods);
  assert.match(partial.development, /avance general del 50%, resultado de la sumatoria de los avances registrados en el primer y segundo periodo académico/);
  assert.doesNotMatch(partial.development, /actividad no fue ejecutada/);
  const zero = monitoringSummary(context, [item(0, 0)], periods[0], 'monitoring_s1', null, periods);
  assert.match(zero.development, /Durante el primer periodo académico, la actividad no fue ejecutada/);
  assert.match(zero.development, /Su ejecución se continuará durante el segundo periodo académico/);
  assert.doesNotMatch(zero.development, /avance parcial del 0%|resta 100%|actividad no se inició/);
  const extra = monitoringSummary(context, [item(100, 20)], periods[1], 'monitoring_s2', null, periods);
  assert.match(extra.development, /segundo seguimiento se reportó un avance adicional del 20%/);
  assert.match(extra.development, /120%/);
  assert.match(extra.development, /sobrecumplimiento/);
});

test('two registered zero cuts produce a concise non-execution balance; missing values are not treated as zero', () => {
  const zero = monitoringSummary(context, [item(0, 0)], periods[1], 'monitoring_s2', null, periods);
  assert.match(zero.development, /Balance acumulado:<\/strong> Al cierre del segundo seguimiento, la actividad no fue ejecutada y no se alcanzó el cumplimiento previsto\.<\/p>/);
  assert.doesNotMatch(zero.development, /resta 100%|un 0% adicional/);
  for (const values of [[null, 0], [0, null], [null, null]]) {
    const pending = monitoringSummary(context, [item(...values)], periods[1], 'monitoring_s2', null, periods);
    assert.doesNotMatch(pending.development, /actividad no fue ejecutada/);
    assert.match(pending.development, /pendientes? de registro/);
  }
});

test('pending-cut wording is precise and retains only the observations of the minute being generated', () => {
  const firstPending = monitoringSummary(context, [item(null, 1)], periods[1], 'monitoring_s2', null, periods);
  assert.match(firstPending.development, /avance general registrado a la fecha es del 1%/);
  assert.match(firstPending.development, /La valoración del primer seguimiento se encuentra pendiente de registro/);
  assert.doesNotMatch(firstPending.development, /no se asume|no se emite|NO INCLUIR OBSERVACION S1/);
  assert.match(firstPending.development, /Observación de cierre S2/);
  const secondPending = monitoringSummary(context, [item(30, null)], periods[1], 'monitoring_s2', null, periods);
  assert.match(secondPending.development, /La valoración del segundo seguimiento se encuentra pendiente de registro/);
  const bothPending = monitoringSummary(context, [item(null, null)], periods[1], 'monitoring_s2', null, periods);
  assert.match(bothPending.development, /Las valoraciones del primer y segundo seguimiento se encuentran pendientes de registro/);
  const firstMinute = monitoringSummary(context, [item(null, 1)], periods[0], 'monitoring_s1', null, periods);
  assert.match(firstMinute.development, /NO INCLUIR OBSERVACION S1/);
  assert.doesNotMatch(firstMinute.development, /Observación de cierre S2/);
});
