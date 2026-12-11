const test = require('node:test');
const assert = require('node:assert/strict');
const { ensureActionRepositoryFolder, REPOSITORY_PROPERTY } = require('./actionPlanRepositoryDriveService');
const counters = () => ({ folders_created: 0, folders_updated: 0, folders_existing: 0 });

test('older folder names with hyphens are reused instead of creating a second folder', async () => {
  let renamed;
  const drive = { files: {
    list: async request => ({ data: { files: !request.q.includes('appProperties has') && request.q.includes("name='Coordinacion-de-Redes'")
      ? [{ id: 'legacy', name: 'Coordinacion-de-Redes', appProperties: {} }] : [] } }),
    update: async request => { renamed = request.requestBody.name; return { data: { id: 'legacy' } }; },
    create: async () => { throw Error('Must reuse the legacy folder'); }
  } };
  assert.equal(await ensureActionRepositoryFolder(drive, { parentId: 'year', name: 'Coordinación de Redes', key: 'unit:legacy' }, counters()), 'legacy');
  assert.equal(renamed, 'Coordinación de Redes');
});

test('simultaneous folder requests use one identity and reuse the created folder', async () => {
  const files = [];
  let created = 0;
  const drive = { files: {
    list: async () => ({ data: { files: [...files] } }),
    create: async ({ requestBody }) => { created++; const file = { id: 'folder', ...requestBody }; files.push(file); return { data: file }; }
  } };
  const options = { parentId: 'annual-folder', name: 'Coordinación de Redes y Telecomunicaciones', key: 'unit:2026:R38' };
  const results = await Promise.all(Array.from({ length: 4 }, () => ensureActionRepositoryFolder(drive, options, counters())));
  assert.deepEqual(results, ['folder', 'folder', 'folder', 'folder']);
  assert.equal(created, 1);
});

test('the stable repository identity wins over another folder with the same visible name', async () => {
  const drive = { files: {
    list: async request => {
      assert.equal(request.orderBy, 'createdTime');
      assert.ok(request.q.includes("appProperties has"));
      return { data: { files: [{ id: 'canonical', name: 'Redes', appProperties: { [REPOSITORY_PROPERTY]: 'unit:term:R38' } }] } };
    },
    create: async () => { throw Error('Must not duplicate'); }
  } };
  assert.equal(await ensureActionRepositoryFolder(drive, { parentId: 'year', name: 'Redes', key: 'unit:term:R38' }, counters()), 'canonical');
});

test('ambiguous truncated names are not reused for another organizational unit', async () => {
  let created = 0;
  const name = 'Coordinación de Especialización en Gestión de Redes Institucionales';
  const drive = { files: {
    list: async request => ({ data: { files: request.q.includes('name contains')
      ? [{ id: 'other-a', name: name.slice(0, 43) }, { id: 'other-b', name: name.slice(0, 44) }] : [] } }),
    create: async () => { created++; return { data: { id: 'correct-folder' } }; }
  } };
  assert.equal(await ensureActionRepositoryFolder(drive, { parentId: 'year', name, key: 'unit:other' }, counters()), 'correct-folder');
  assert.equal(created, 1);
});
