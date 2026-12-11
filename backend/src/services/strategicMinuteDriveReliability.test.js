const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('./actionPlanRepositoryDriveService');
const pdf = require('./strategicMinutePdfService');
const { StrategicMinuteVersion, StrategicSyncJob } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');

async function fixture(run) {
  const originals = [repository.buildActionRepositoryDriveClient, pdf.ensureMinuteFinalPdfBuffer, StrategicMinuteVersion.findByPk, sequelize.transaction, StrategicSyncJob.findOne, StrategicSyncJob.create];
  const servicePath = require.resolve('./strategicPlanningDriveService');
  const previousModule = require.cache[servicePath];
  const stored = { id: 'minute-test', content_hash: 'hash-before', content: { desarrollo: ['Texto actual'] }, version: 1, drive_file_id: null };
  const meeting = { id: 'meeting', title: 'Acta S2', type: 'monitoring_s2', starts_at: '2026-12-01',
    actionPlan: { id: 'plan', term_id: 'term', catalog_item_id: 'unit', code: '2026-R38', organizationalUnit: { code: 'R38', name: 'Redes y Telecomunicaciones' },
      term: { id: 'term', year: 2026, strategicPlan: { id: 'ped', drive_root_id: 'institutional-root' } } } };
  const calls = { created: [], updated: [] };
  const jobs = [];
  StrategicSyncJob.create = async data => {
    const row = { id: `job-${jobs.length + 1}`, status: 'queued', attempts: 0, ...data,
      async update(values) { Object.assign(this, values); } };
    jobs.push(row); return row;
  };
  StrategicSyncJob.findOne = async ({ where }) => jobs.find(row => {
    if (['id', 'entity_id', 'entity_type', 'operation'].some(key => where[key] && where[key] !== row[key])) return false;
    if (where.status) return where.status[Op.in].includes(row.status);
    return (row.status === 'queued' && (!row.next_attempt_at || row.next_attempt_at <= new Date()))
      || (row.status === 'processing' && row.leased_until < new Date());
  }) || null;
  let serial = 0;
  const drive = { files: {
    list: async () => ({ data: { files: [] } }),
    get: async () => ({ data: { parents: ['old-minutes-folder'] } }),
    create: async request => {
      if (request.requestBody.mimeType === 'application/vnd.google-apps.folder') return { data: { id: `folder-${++serial}` } };
      calls.created.push(request); return { data: { id: 'pdf-file', webViewLink: 'https://example.invalid/pdf' } };
    },
    update: async request => { calls.updated.push(request); return { data: { id: 'pdf-file', webViewLink: 'https://example.invalid/pdf' } }; }
  } };
  repository.buildActionRepositoryDriveClient = () => drive;
  pdf.ensureMinuteFinalPdfBuffer = async () => Buffer.from('%PDF-fixture');
  sequelize.transaction = async work => work({ LOCK: { UPDATE: true } });
  StrategicMinuteVersion.findByPk = async () => ({ ...stored, content: structuredClone(stored.content), meeting,
    async update(values) { Object.assign(stored, values); Object.assign(this, values); } });
  delete require.cache[servicePath];
  try { await run({ ...require('./strategicPlanningDriveService'), stored, drive, calls, jobs }); }
  finally {
    await new Promise(setImmediate);
    [repository.buildActionRepositoryDriveClient, pdf.ensureMinuteFinalPdfBuffer, StrategicMinuteVersion.findByPk, sequelize.transaction, StrategicSyncJob.findOne, StrategicSyncJob.create] = originals;
    delete require.cache[servicePath]; if (previousModule) require.cache[servicePath] = previousModule;
  }
}

test('concurrent minute syncs reuse the same PDF instead of creating duplicates', () => fixture(async ({ syncMinute, stored, calls }) => {
  await Promise.all([syncMinute(stored.id), syncMinute(stored.id)]);
  assert.equal(calls.created.length, 1);
  assert.equal(calls.updated.length, 1);
  assert.equal(stored.content.drive_sync_status, 'synced');
}));

async function until(condition) {
  for (let i = 0; i < 100; i++) {
    if (condition()) return;
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  assert.fail('The queued Drive operation did not finish');
}

test('failed immediate uploads remain queued and are not marked as completed', () => fixture(async ({ requestMinuteDriveSync, stored, drive, jobs }) => {
  const create = drive.files.create;
  drive.files.create = async request => {
    if (request.media) throw new Error('Temporary network outage');
    return create(request);
  };
  await requestMinuteDriveSync(stored.id, 'author');
  await until(() => jobs[0].attempts === 1 && jobs[0].status === 'queued' && stored.content.drive_sync_status === 'error');
  assert.ok(jobs[0].next_attempt_at > new Date());
  assert.equal(jobs[0].completed_at, undefined);
  assert.equal(jobs[0].error_message, 'Temporary network outage');
}));

test('an edit during an active upload gets a durable follow-up job and the latest PDF', () => fixture(async ({ requestMinuteDriveSync, stored, drive, jobs, calls }) => {
  let started = false;
  let release;
  const barrier = new Promise(resolve => { release = resolve; });
  const create = drive.files.create;
  drive.files.create = async request => {
    if (request.media) { started = true; await barrier; }
    return create(request);
  };
  await requestMinuteDriveSync(stored.id, 'author');
  await until(() => started);
  stored.content = { desarrollo: ['Versión más reciente'] }; stored.content_hash = 'latest-hash';
  await requestMinuteDriveSync(stored.id, 'author');
  assert.equal(jobs.length, 2);
  release();
  await until(() => jobs.every(job => job.status === 'completed'));
  assert.equal(stored.content.drive_synced_hash, 'latest-hash');
  assert.deepEqual(stored.content.desarrollo, ['Versión más reciente']);
  assert.equal(calls.created.length, 1);
  assert.equal(calls.updated.length, 1);
}));

test('expired processing leases from a previous backend run are recovered', () => fixture(async ({ processOneSyncJob, stored }) => {
  const job = await StrategicSyncJob.create({ entity_type: 'minute', entity_id: stored.id, operation: 'upsert',
    status: 'processing', attempts: 1, leased_until: new Date(Date.now() - 10000) });
  assert.equal(await processOneSyncJob(), true);
  assert.equal(job.status, 'completed');
  assert.equal(job.attempts, 2);
}));

test('an edit made during upload survives; the uploaded older hash stays pending', () => fixture(async ({ syncMinute, stored, drive }) => {
  const create = drive.files.create;
  drive.files.create = async request => {
    if (request.media) { stored.content = { desarrollo: ['Nueva edición durante la subida'] }; stored.content_hash = 'new-hash'; }
    return create(request);
  };
  await syncMinute(stored.id);
  assert.deepEqual(stored.content.desarrollo, ['Nueva edición durante la subida']);
  assert.equal(stored.content.drive_synced_hash, 'hash-before');
  assert.equal(stored.content.drive_sync_status, 'pending');
}));

test('permission errors never cause a replacement file to be created', () => fixture(async ({ syncMinute, stored, drive, calls }) => {
  stored.drive_file_id = 'existing-file';
  drive.files.update = async () => { throw Object.assign(new Error('Forbidden'), { code: 403 }); };
  await assert.rejects(syncMinute(stored.id), { code: 403 });
  assert.equal(calls.created.length, 0);
  assert.equal(stored.drive_file_id, 'existing-file');
}));

test('quota exhaustion rejects the sync and preserves the text instead of claiming success', () => fixture(async ({ syncMinute, stored, drive }) => {
  const create = drive.files.create;
  drive.files.create = async request => {
    if (request.media) throw Object.assign(new Error('Service Accounts do not have storage quota'), { code: 403 });
    return create(request);
  };
  await assert.rejects(syncMinute(stored.id), { code: 'DRIVE_STORAGE_QUOTA' });
  assert.equal(stored.content.storage_quota_limited, true);
  assert.equal(stored.content.drive_sync_status, 'error');
  assert.deepEqual(stored.content.desarrollo, ['Texto actual']);
}));

test('a PDF created by the repository is recovered and moved to the canonical folder', () => fixture(async ({ syncMinute, stored, drive, calls }) => {
  drive.files.list = async request => ({ data: { files: request.q.includes("key='siacPeiMinuteId'") ? [{ id: 'recovered-pdf' }] : [] } });
  await syncMinute(stored.id);
  assert.equal(calls.created.length, 0);
  assert.equal(calls.updated[0].fileId, 'recovered-pdf');
  assert.equal(calls.updated[0].removeParents, 'old-minutes-folder');
}));
