const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generateMonitoringMinute } = require('./actionPlanMonitoringWriting');
const input = { context: { action_plan: '2028-R76', term: 2028 }, period: { id: 's1' }, kind: 'monitoring_s1', items: [
  { code: '2028-R76-001', activity: 'Actividad <script>no ejecutar</script>', target: '100%', monitoringResults: [
    { monitoring_period_id: 's1', physical_progress: 30, observations: 'Falta validar el soporte.\nRevisar el informe.' },
    { monitoring_period_id: 's2', physical_progress: 70, observations: 'OBSERVACIÓN AJENA AL CORTE' }
  ] }
] };
test('AI analysis is structured per activity; original evidence and line breaks are retained and escaped', async () => {
  const key = process.env.OPENAI_API_KEY, originalFetch = global.fetch;
  process.env.OPENAI_API_KEY = 'test-key';
  global.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    assert.doesNotMatch(body.input, /AJENA AL CORTE/);
    assert.match(body.instructions, /No inventes responsables/);
    return { ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Revisar el avance documentado.', activities: [{ code: '2028-R76-001', analysis: 'Se requiere validar el soporte antes de concluir su cumplimiento.' }], conclusions: ['El soporte requiere validación.'], commitments: ['Proponer la revisión del informe registrado.'] }) }) };
  };
  try {
    const result = await generateMonitoringMinute(input);
    assert.equal(result.writing_mode, 'ai');
    assert.match(result.development, /<h3>1\. 2028-R76-001/);
    assert.match(result.development, /&lt;script&gt;/);
    assert.doesNotMatch(result.development, /<script>|AJENA AL CORTE/);
    assert.match(result.development, /Falta validar el soporte\.<br>Revisar el informe\./);
    assert.match(result.development, /Avance S1:<\/strong> 30%/);
    assert.match(result.conclusions, /<h3>Conclusiones.*<ol><li>/);
    assert.match(result.conclusions, /Compromisos propuestos para revisión/);
  } finally { global.fetch = originalFetch; if (key === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = key; }
});
test('missing AI or malformed responses return structured, contextual conclusions rather than losing activities', async () => {
  const key = process.env.OPENAI_API_KEY, originalFetch = global.fetch;
  try {
    delete process.env.OPENAI_API_KEY;
    const result = await generateMonitoringMinute(input);
    assert.equal(result.writing_mode, 'structured_records');
    assert.match(result.development, /<p><strong>Observaciones S1:/);
    assert.match(result.conclusions, /Se revisaron 1 actividades del corte S1/);
    process.env.OPENAI_API_KEY = 'test-key';
    global.fetch = async () => ({ ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Texto', activities: [{ code: 'OTRO-PLAN', analysis: 'Texto' }], conclusions: ['Texto'], commitments: ['Texto'] }) }) });
    const fallback = await generateMonitoringMinute(input);
    assert.equal(fallback.writing_mode, 'structured_records');
    assert.doesNotMatch(fallback.development, /OTRO-PLAN/);
    global.fetch = async () => { throw new Error('Servicio no disponible'); };
    assert.equal((await generateMonitoringMinute(input)).writing_mode, 'structured_records');
  } finally { global.fetch = originalFetch; if (key === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = key; }
});
