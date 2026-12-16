const test = require('node:test');
const assert = require('node:assert/strict');
const { notebookPoints, notebookSections, normalizeNoteEdits, notebookConclusions } = require('./actionPlanNotebookWriting');
const { generateMonitoringMinute } = require('./actionPlanMonitoringWriting');

test('notebook numbering, inline points, paragraphs and dates retain their order and separation', () => {
  for (const text of ['1. revisar informe\n2. validar soportes', '1.revisar informe 2.validar soportes']) {
    assert.deepEqual(notebookPoints(text).map(({ number, text }) => ({ number, text })), [{ number: 1, text: 'revisar informe' }, { number: 2, text: 'validar soportes' }]);
  }
  assert.deepEqual(notebookPoints('3. Revisar\n5. Validar').map(point => point.number), [3, 5]);
  assert.equal(notebookPoints('Avance: 50.5 %. Fecha: 16/12/2026.').length, 1);
  assert.equal(notebookPoints('Primer párrafo\ncontinuación.\n\nSegundo párrafo.').length, 2);
  assert.equal(notebookPoints('1. Revisar.\n2. ')[0].text, 'Revisar.');
  assert.equal(notebookPoints('• Revisar.\n• ')[0].text, 'Revisar.');
  assert.deepEqual(notebookPoints('1. '), []);
  assert.deepEqual(notebookPoints('• '), []);
});

test('rewriting cannot remove points or change figures and rendered notes remain safe HTML', () => {
  const points = notebookPoints('1. revisar avance del 50%\n2. validar <script>alerta</script>');
  assert.equal(normalizeNoteEdits(points, [{ id: 'note-1', text: 'Revisar el avance del 60%.' }, { id: 'note-2', text: 'Validar el soporte.' }]), null);
  assert.equal(normalizeNoteEdits(points, [{ id: 'note-1', text: 'Revisar el avance del 50%.' }]), null);
  const html = notebookConclusions(points);
  assert.match(html, /<strong>1\.<\/strong>/);
  assert.match(html, /<strong>2\.<\/strong>/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>|Recomendaciones/);
});
test('legacy notebook content is unified without loss and bullet points remain separated', () => {
  const points = notebookSections({ text: '• Nota uno\n• Nota dos', commitments: '1. Entregar informe', conclusions: '1. Resultado revisado' });
  assert.equal(points.length, 4);
  assert.deepEqual(points.map(point => point.section), ['notes', 'notes', 'notes', 'notes']);
  const html = notebookConclusions(points);
  assert.match(html, /Conclusiones \/ Compromisos/);
  assert.match(html, /<strong>•<\/strong> Nota uno/);
  assert.doesNotMatch(html, /<h3>Compromisos<\/h3>|<h3>Conclusiones<\/h3>/);
  assert(html.indexOf('Entregar informe') < html.indexOf('Resultado revisado'));
});

const input = { context: { action_plan: 'Plan A', term: 2026 }, period: { id: 's1' }, kind: 'monitoring_s1', periods: [], items: [
  { code: '2026-A-001', activity: 'Actividad A', monitoringResults: [{ monitoring_period_id: 's1', physical_progress: 50, observations: 'Observación del primer corte' }, { monitoring_period_id: 's2', physical_progress: 20, observations: 'OTRO CORTE' }] }
], notebook: { revision: 4, text: '1. revisar el informe del 50%\n2. validar soportes' } };

test('S1 and S2 generate objective/development from the cut and conclusions only from the same numbered notebook points', async () => {
  const original = [global.fetch, process.env.OPENAI_API_KEY];
  process.env.OPENAI_API_KEY = 'test-key';
  global.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    const content = JSON.parse(body.input);
    assert.equal(body.store, false);
    assert.deepEqual(content.notebook_points.map(point => point.number), [1, 2]);
    if (content.cut === 'S1') assert.doesNotMatch(body.input, /OTRO CORTE/);
    assert.equal(body.text.format.schema.properties.conclusions, undefined);
    assert.match(body.instructions, /No combines, elimines ni resumas/);
    return { ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Evaluar el seguimiento.', activities: [{ code: '2026-A-001', analysis: 'Análisis de los avances registrados.' }],
      note_edits: [{ id: 'note-2', text: 'Validar los soportes.' }, { id: 'note-1', text: 'Revisar el informe del 50%.' }], recommendations: ['Se sugiere verificar la trazabilidad de los soportes.'] }) }) };
  };
  try {
    for (const kind of ['monitoring_s1', 'monitoring_s2']) {
      const result = await generateMonitoringMinute({ ...input, kind, period: { id: kind === 'monitoring_s1' ? 's1' : 's2' }, periods: [{ id: 's1', code: 'S1', position: 1 }, { id: 's2', code: 'S2', position: 2 }] });
      assert.equal(result.writing_mode, 'ai');
      assert.equal(result.conclusions_source, 'plan_notebook');
      assert.equal(result.notebook_revision, 4);
      assert(result.conclusions.indexOf('Revisar el informe') < result.conclusions.indexOf('Validar los soportes'));
      assert.match(result.conclusions, /Recomendaciones ejecutivas para consideración/);
      assert.doesNotMatch(result.conclusions, /Se revisaron|actividades sin observaciones|Completar las valoraciones/);
      assert.match(result.development, /Análisis de los avances registrados/);
    }
  } finally { global.fetch = original[0]; if (original[1] === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = original[1]; }
});

test('AI failures retain every original note; blank notes leave conclusions empty and concertation ignores notebooks', async () => {
  const original = [global.fetch, process.env.OPENAI_API_KEY];
  try {
    delete process.env.OPENAI_API_KEY;
    const result = await generateMonitoringMinute(input);
    assert.equal(result.writing_mode, 'structured_records');
    assert.match(result.conclusions, /revisar el informe del 50%/);
    assert.match(result.conclusions, /validar soportes/);
    assert.doesNotMatch(result.conclusions, /Recomendaciones/);
    const blank = await generateMonitoringMinute({ ...input, notebook: { text: '  ' } });
    assert.equal(blank.conclusions, '');
    assert.equal(blank.conclusions_source, 'no_notes');
    assert(blank.objective && blank.development);
    const concertation = await generateMonitoringMinute({ ...input, kind: 'formulation' });
    assert.match(concertation.conclusions, /Conclusiones de la concertación/);
    assert.doesNotMatch(concertation.conclusions, /revisar el informe del 50%/);
    assert.equal(concertation.conclusions_source, undefined);
    process.env.OPENAI_API_KEY = 'test-key';
    global.fetch = async () => ({ ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Revisar', activities: [{ code: '2026-A-001', analysis: 'Revisar' }], note_edits: [{ id: 'note-1', text: 'Cambio al 99%.' }], recommendations: [] }) }) });
    const invalid = await generateMonitoringMinute(input);
    assert.equal(invalid.writing_reason, 'invalid_notebook_response');
    assert.match(invalid.conclusions, /revisar el informe del 50%/);
    assert.match(invalid.conclusions, /validar soportes/);
  } finally { global.fetch = original[0]; if (original[1] === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = original[1]; }
});

test('with AI and no notes only objective and development are requested for both follow-ups', async () => {
  const original = [global.fetch, process.env.OPENAI_API_KEY];
  process.env.OPENAI_API_KEY = 'test-key';
  global.fetch = async (_url, options) => {
    const request = JSON.parse(options.body);
    assert.deepEqual(request.text.format.schema.required, ['objective', 'activities']);
    assert.equal(request.text.format.schema.properties.note_edits, undefined);
    assert.equal(request.text.format.schema.properties.recommendations, undefined);
    assert.equal(request.text.format.schema.properties.conclusions, undefined);
    return { ok: true, json: async () => ({ output_text: JSON.stringify({ objective: 'Revisar el seguimiento.', activities: [{ code: '2026-A-001', analysis: 'Se revisa el avance registrado.' }] }) }) };
  };
  try {
    for (const kind of ['monitoring_s1', 'monitoring_s2']) {
      const result = await generateMonitoringMinute({ ...input, kind, period: { id: kind === 'monitoring_s1' ? 's1' : 's2' }, periods: [{ id: 's1', code: 'S1', position: 1 }, { id: 's2', code: 'S2', position: 2 }], notebook: { text: '', revision: 0 } });
      assert.equal(result.writing_mode, 'ai');
      assert.equal(result.conclusions, '');
      assert.equal(result.notebook_points, 0);
      assert.equal(result.objective, 'Revisar el seguimiento.');
      assert.match(result.development, /Se revisa el avance registrado/);
    }
  } finally { global.fetch = original[0]; if (original[1] === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = original[1]; }
});
