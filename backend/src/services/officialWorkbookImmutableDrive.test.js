const test = require('node:test');
const assert = require('node:assert/strict');
const { upsertFile } = require('./actionPlanRepositoryDriveService');
const options = { parentId: 'folder', name: 'DIR-PE-FR-003_LONG-PLAN-CODE-2026-R74_2026_V2.xlsx', key: 'official:plan:v:2', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('new immutable workbook'), hash: 'hash-v2', immutable: true };
const counters = () => ({ files_unchanged: 0, files_updated: 0, files_created: 0 });

test('a versioned upload uses an exact file identity and never the legacy prefix match', async () => {
  const queries = [];
  let creates = 0;
  const drive = { files: { list: async input => { queries.push(input.q); return { data: { files: [] } }; },
    create: async () => { creates++; return { data: { id: 'version2' } }; }, update: async () => { throw Error('Must never replace a historical workbook'); } } };
  assert.equal(await upsertFile(drive, options, counters()), 'version2');
  assert.equal(creates, 1);
  assert.ok(queries.every(query => !query.includes('name contains')));
});

test('an immutable version is reused for the same hash and rejects different bytes', async () => {
  const drive = { files: { list: async () => ({ data: { files: [{ id: 'existing', appProperties: { contentHash: 'hash-v2' } }] } }),
    create: async () => { throw Error('Must not duplicate'); }, update: async () => { throw Error('Must not overwrite'); } } };
  assert.equal(await upsertFile(drive, options, counters()), 'existing');
  await assert.rejects(upsertFile(drive, { ...options, hash: 'another-hash' }, counters()), /no se sobrescribió/);
});
