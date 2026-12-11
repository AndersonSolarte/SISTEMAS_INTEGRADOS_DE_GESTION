const { test } = require('node:test');
const assert = require('node:assert/strict');
const repository = require('./actionPlanRepositoryDriveService');
const pdf = require('./strategicMinutePdfService');
const { StrategicMinuteVersion } = require('../models');
const { sequelize } = require('../config/database');

test('concertation, S1 and S2 sync independent PDFs to the selected annual plan minutes folder', async () => {
  const original = [repository.buildActionRepositoryDriveClient, pdf.ensureMinuteFinalPdfBuffer, StrategicMinuteVersion.findByPk, sequelize.transaction];
  sequelize.transaction = async work => work({ LOCK: { UPDATE: true } });
  const servicePath = require.resolve('./strategicPlanningDriveService');
  const previousModule = require.cache[servicePath];
  const created = [];
  const folders = new Map();
  let serial = 0;
  const drive = { files: {
    list: async () => ({ data: { files: [] } }),
    create: async (request) => {
      const id = `fake-drive-${++serial}`;
      if (request.requestBody.mimeType === 'application/vnd.google-apps.folder') folders.set(id, request.requestBody);
      else created.push({ id, ...request });
      return { data: { id, webViewLink: `https://example.invalid/${id}` } };
    }
  } };
  repository.buildActionRepositoryDriveClient = () => drive;
  pdf.ensureMinuteFinalPdfBuffer = async () => Buffer.from('%PDF-fake-fixture');
  delete require.cache[servicePath];
  try {
    const { syncMinute } = require('./strategicPlanningDriveService');
    for (const [index, type] of ['formulation', 'monitoring_s1', 'monitoring_s2'].entries()) {
      const minute = { id: `minute-${index}`, version: 1, content_hash: `hash-${index}`, content: {},
        meeting: { id: `meeting-${index}`, type, monitoring_period_id: index ? `cut-${index}` : null, title: `Acta ${type}`, starts_at: '2028-12-10T10:00:00Z',
          actionPlan: { id: 'plan-76', code: '2028-R76', term_id: 'term-2028', catalog_item_id: 'unit-76', organizationalUnit: { code: 'R76', name: 'Dependencia de prueba' }, term: { id: 'term-2028', year: 2028, strategicPlan: { id: 'ped', name: 'PED', drive_root_id: 'fake-root' } } } },
        async update(values) { Object.assign(this, values); } };
      StrategicMinuteVersion.findByPk = async (id) => { assert.equal(id, minute.id); return minute; };
      const result = await syncMinute(minute.id);
      assert.equal(minute.drive_file_id, result.id);
      assert.equal(minute.content.drive_file_url, result.webViewLink);
      assert.equal(minute.content.drive_folder_id, result.folderId);
      const file = created[index];
      assert.equal(file.requestBody.appProperties.meetingType, type);
      assert.equal(file.requestBody.appProperties.actionPlanCode, '2028-R76');
      assert.equal(file.requestBody.appProperties.termYear, '2028');
      assert.equal(file.requestBody.appProperties.siacPeiMinuteId, minute.id);
      const folder = folders.get(file.requestBody.parents[0]);
      assert.match(folder.name, /ACTAS DE REUNI/);
      assert.match(JSON.stringify(folder.appProperties), /term-2028:unit-76/);
      const unit = folders.get(folder.parents[0]);
      assert.equal(unit.name, 'Dependencia de prueba');
      assert.match(JSON.stringify(unit.appProperties), /term-2028:unit-76/);
      const year = folders.get(unit.parents[0]);
      assert.match(year.name, /2028/);
    }
    assert.equal(new Set(created.map((file) => file.id)).size, 3);
  } finally {
    [repository.buildActionRepositoryDriveClient, pdf.ensureMinuteFinalPdfBuffer, StrategicMinuteVersion.findByPk, sequelize.transaction] = original;
    delete require.cache[servicePath];
    if (previousModule) require.cache[servicePath] = previousModule;
  }
});
