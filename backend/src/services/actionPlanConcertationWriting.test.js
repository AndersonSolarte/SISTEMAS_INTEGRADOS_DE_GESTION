const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generateStrategicMinuteSummary } = require('./strategicMinuteWritingService');
const { concertationSummary } = require('./actionPlanConcertationWriting');
const context = { action_plan: '2029-R76', term: 2029, responsible_area: 'Área de prueba' };
const activities = Array.from({ length: 26 }, (_, index) => ({ codigo: `2029-R76-${String(index + 1).padStart(3, '0')}`, actividad: `Actividad prevista ${index + 1}`, tipo_indicador: 'Resultado', indicador: `Indicador ${index + 1}`, meta: '100%', fecha_inicio: '2029-01-01', fecha_fin: '2029-11-30' }));

test('concertation contains all activities in explicit blocks, with fields and contextual conclusions separated', async () => {
  const key = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    const result = await generateStrategicMinuteSummary({ context, activities });
    assert.equal(result.writing_mode, 'structured_records');
    assert.equal(result.activities_analyzed, 26);
    assert.match(result.objective, /26 actividades/);
    assert.match(result.objective, /2029/);
    assert.equal((result.development.match(/<h3>\d+\./g) || []).length, 26);
    assert.match(result.development, /2029-R76-026/);
    assert.match(result.development, /<p><strong>Indicador:<\/strong> Indicador 1<\/p>/);
    assert.match(result.development, /<p><strong>Meta prevista:<\/strong> 100%<\/p>/);
    assert.match(result.conclusions, /Conclusiones de la concertación<\/h3><ol>/);
    assert.match(result.conclusions, /Compromisos propuestos para validar en la reunión/);
    assert.doesNotMatch(result.conclusions, /2026|Se aprueban/);
  } finally { if (key === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = key; }
});
test('AI provides analysis per activity while the application preserves original goals, dates and codes', async () => {
  const key = process.env.OPENAI_API_KEY, originalFetch = global.fetch;
  process.env.OPENAI_API_KEY = 'test-key';
  global.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    const input = JSON.parse(body.input);
    assert.equal(input.cut, 'concertation');
    assert.equal(input.activities.length, 26);
    assert.match(body.instructions, /no las presentes como ejecutadas ni aprobadas/);
    return { ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Concertar la programación integral del plan para 2029.', activities: input.activities.map((activity) => ({ code: activity.code, analysis: `Análisis de la programación de ${activity.code}.` })), conclusions: ['Se revisa la programación de las actividades del plan.'], commitments: ['Proponer la validación del cronograma 2029-R76-001.'] }) }) };
  };
  try {
    const result = await generateStrategicMinuteSummary({ context, activities });
    assert.equal(result.writing_mode, 'ai');
    assert.match(result.development, /Análisis de la programación de 2029-R76-026/);
    assert.match(result.development, /2029-01-01 al 2029-11-30/);
    assert.match(result.conclusions, /<li>Proponer la validación del cronograma 2029-R76-001\.<\/li>/);
  } finally { global.fetch = originalFetch; if (key === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = key; }
});
test('missing data is identified instead of inventing dates or metrics; source HTML is escaped', () => {
  const result = concertationSummary(context, [{ codigo: '2029-R76-001', actividad: '<script>dato</script>' }]);
  assert.match(result.development, /&lt;script&gt;dato&lt;\/script&gt;/);
  assert.doesNotMatch(result.development, /<script>/);
  assert.match(result.development, /Inicio no registrado/);
  assert.match(result.development, /Meta prevista:<\/strong> No registrada/);
  assert.match(result.conclusions, /precisar el plazo registrado de 2029-R76-001/);
});
