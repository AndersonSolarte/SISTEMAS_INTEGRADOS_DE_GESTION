const { test } = require('node:test');
const assert = require('node:assert/strict');
const PdfPrinter = require('pdfmake');
const { monitoringSummary } = require('./actionPlanMinuteKind');
const { generateStrategicMinutePdf } = require('./strategicMinutePdfService');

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
