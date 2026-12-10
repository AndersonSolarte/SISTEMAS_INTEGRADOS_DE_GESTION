const { test } = require('node:test');
const assert = require('node:assert/strict');
const PdfPrinter = require('pdfmake');
const { monitoringSummary } = require('./actionPlanMinuteKind');
const { generateStrategicMinutePdf } = require('./strategicMinutePdfService');
const { concertationSummary } = require('./actionPlanConcertationWriting');

test('action-plan PDF keeps each activity, field, observation line and conclusion in separate text nodes across pages', async () => {
  const records = Array.from({ length: 20 }, (_, i) => ({ code: `2028-R76-${i + 1}`, activity: `Actividad ${i + 1}`, indicator: `Indicador ${i + 1}`, target: '100%',
    monitoringResults: [{ monitoring_period_id: 's1', physical_progress: 25, observations: `Observación ${i + 1}\nSegunda línea ${i + 1}` }] }));
  const summary = monitoringSummary({ action_plan: '2028-R76', term: 2028 }, records, { id: 's1' }, 'monitoring_s1');
  const original = PdfPrinter.prototype.createPdfKitDocument;
  let definition;
  PdfPrinter.prototype.createPdfKitDocument = function (value, ...args) { definition = value; return original.call(this, value, ...args); };
  try {
    const buffer = await generateStrategicMinutePdf({ minute: { version: 1, content: { fecha: '10/12/2028', objetivo: [summary.objective], desarrollo: [summary.development], conclusiones: [summary.conclusions], participantes: [] } } });
    assert.equal(buffer.subarray(0, 4).toString(), '%PDF');
    const texts = [];
    const visit = (value) => { if (!value || typeof value !== 'object') return; if (typeof value.text === 'string') texts.push(value); Object.values(value).forEach((entry) => Array.isArray(entry) ? entry.forEach(visit) : visit(entry)); };
    visit(definition);
    assert(texts.some((node) => node.bold && node.text.includes('1. 2028-R76-1')));
    assert(texts.some((node) => node.text === 'Indicador: Indicador 1'));
    assert(texts.some((node) => node.text === 'Avance S1: 25%'));
    assert(texts.some((node) => node.text === 'Observaciones S1: Observación 1\nSegunda línea 1'));
    assert(texts.some((node) => node.text.includes('20. 2028-R76-20')));
    assert(texts.some((node) => node.bold && node.text === 'Compromisos propuestos para revisión'));
    assert.doesNotThrow(() => JSON.stringify(definition));
  } finally { PdfPrinter.prototype.createPdfKitDocument = original; }
});

test('concertation PDF preserves the overall objective, activity headings, individual fields and separate commitment lists', async () => {
  const summary = concertationSummary({ action_plan: '2029-R76', term: 2029 }, [
    { codigo: '2029-R76-001', actividad: 'Primera actividad', indicador: 'Primer indicador', meta: '80%', fecha_inicio: '2029-01-01', fecha_fin: '2029-10-31' },
    { codigo: '2029-R76-002', actividad: 'Segunda actividad', indicador: 'Segundo indicador', meta: '100%' }
  ]);
  const original = PdfPrinter.prototype.createPdfKitDocument;
  let definition;
  PdfPrinter.prototype.createPdfKitDocument = function (value, ...args) { definition = value; return original.call(this, value, ...args); };
  try {
    const buffer = await generateStrategicMinutePdf({ minute: { version: 1, content: { objetivo: [summary.objective], desarrollo: [summary.development], conclusiones: [summary.conclusions], participantes: [] } } });
    assert.equal(buffer.subarray(0, 4).toString(), '%PDF');
    const nodes = [];
    const visit = (value) => { if (!value || typeof value !== 'object') return; if (typeof value.text === 'string') nodes.push(value); Object.values(value).forEach((entry) => Array.isArray(entry) ? entry.forEach(visit) : visit(entry)); };
    visit(definition);
    assert(nodes.some((node) => node.text.includes('Concertar las 2 actividades')));
    assert(nodes.some((node) => node.bold && node.text.includes('1. 2029-R76-001')));
    assert(nodes.some((node) => node.bold && node.text.includes('2. 2029-R76-002')));
    assert(nodes.some((node) => node.text === 'Meta prevista: 80%'));
    assert(nodes.some((node) => node.text === 'Plazo de ejecución: 2029-01-01 al 2029-10-31'));
    assert(nodes.some((node) => node.bold && node.text === 'Conclusiones de la concertación'));
    assert(nodes.some((node) => node.bold && node.text === 'Compromisos propuestos para validar en la reunión'));
  } finally { PdfPrinter.prototype.createPdfKitDocument = original; }
});

test('second monitoring PDF presents S1, S2 and total as separate fields and keeps the closing observation', async () => {
  const periods = [{ id: 's1', code: 'S1' }, { id: 's2', code: 'S2' }];
  const summary = monitoringSummary({ action_plan: '2028-R76', term: 2028 }, [{ code: '2028-R76-001', activity: 'Actividad', monitoringResults: [
    { monitoring_period_id: 's1', physical_progress: 50, observations: 'NO COPIAR OBSERVACION ANTERIOR' },
    { monitoring_period_id: 's2', physical_progress: 50, observations: 'Informe final presentado' }
  ] }], periods[1], 'monitoring_s2', null, periods);
  const original = PdfPrinter.prototype.createPdfKitDocument;
  let definition;
  PdfPrinter.prototype.createPdfKitDocument = function (value, ...args) { definition = value; return original.call(this, value, ...args); };
  try {
    const buffer = await generateStrategicMinutePdf({ minute: { version: 1, content: { objetivo: [summary.objective], desarrollo: [summary.development], conclusiones: [summary.conclusions], participantes: [] } } });
    assert.equal(buffer.subarray(0, 4).toString(), '%PDF');
    const json = JSON.stringify(definition);
    assert.match(json, /Avance S1: 50%/);
    assert.match(json, /Avance S2: 50%/);
    assert.match(json, /Cumplimiento acumulado \(S1 \+ S2\): 100%/);
    assert.match(json, /Informe final presentado/);
    assert.doesNotMatch(json, /NO COPIAR OBSERVACION ANTERIOR/);
  } finally { PdfPrinter.prototype.createPdfKitDocument = original; }
});
