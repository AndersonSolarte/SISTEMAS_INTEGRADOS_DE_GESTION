const test = require('node:test');
const assert = require('node:assert/strict');

test('complete official workbook includes corrected result, achievement and impact without duplicating activities', async t => {
  const models = require('../models');
  const original = [models.StrategicCatalogItem.findAll, models.StrategicElement.findAll];
  models.StrategicCatalogItem.findAll = async () => [];
  models.StrategicElement.findAll = async () => [];
  t.after(() => { [models.StrategicCatalogItem.findAll, models.StrategicElement.findAll] = original; });
  const buffer = await require('./actionPlanRepositoryDriveService').buildOfficialWorkbook({
    code: '2027-R76', term: { year: 2027, strategic_plan_id: 'fixture' }, organizationalUnit: { name: 'Fixture' },
    items: [{ code: '2027-R76-001', activity: 'Actividad completa', indicator: 'Original primary', target: '10', custom_values: {
      indicadorResultado: 'R-2027-R76-001 Resultado aprobado', metaResultado: 'Meta resultado',
      indicadorLogro: 'L-2027-R76-001 Logro corregido', metaLogro: 'Meta logro',
      indicadorImpacto: 'I-2027-R76-001 Impacto corregido', metaImpacto: 'Meta impacto'
    } }]
  });
  const workbook = new (require('exceljs').Workbook)();
  await workbook.xlsx.load(buffer);
  const rows = [];
  workbook.worksheets[0].eachRow(row => rows.push(JSON.stringify(row.values)));
  const text = rows.join('\n');
  for (const value of ['Resultado aprobado', 'Logro corregido', 'Impacto corregido', 'Meta resultado', 'Meta logro', 'Meta impacto']) assert.ok(text.includes(value), value);
  assert.equal(rows.filter(row => row.includes('Actividad completa')).length, 1);
});
