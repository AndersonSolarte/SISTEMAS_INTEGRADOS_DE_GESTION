const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

test('local concurrent sync workers publish one immutable file and sequence per plan', { skip: process.env.RUN_WORKBOOK_VERSION_DB_TESTS !== '1' }, async () => {
  const { sequelize } = require('../config/database');
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host), 'Local database only');
  const { User, StrategicTerm: Term, StrategicCatalogItem: Unit, StrategicActionPlan: Plan, StrategicOfficialWorkbookVersion: Version } = require('../models');
  await Version.sync();
  let user, unit, plan;
  try {
    const token = crypto.randomUUID().slice(0, 8);
    const term = await Term.findOne({ where: { year: 2026 } });
    user = await User.create({ nombre: 'Concurrent workbook fixture', username: 'workbook-concurrent-' + token, email: 'concurrent-' + token + '@example.invalid', password: crypto.randomUUID(), role: 'administrador', estado: 'activo' });
    unit = await Unit.create({ strategic_plan_id: term.strategic_plan_id, catalog_type: 'organizational_unit', code: 'R97' + Date.now().toString().slice(-7), name: 'Concurrent workbook fixture' });
    plan = await Plan.create({ term_id: term.id, catalog_item_id: unit.id, code: 'CONCURRENT-' + token, title: 'Concurrent workbook fixture', created_by: user.id });
    let revision = 1, generated = 0, uploads = 0;
    const files = new Map();
    const service = require('./officialWorkbookVersionService').createOfficialWorkbookVersionService({ sequelize, Plan, Version,
      loadData: async () => ({ revision }), generate: async data => { generated++; return Buffer.from(JSON.stringify(data)); },
      fileName: (_, data, version) => 'Workbook_V' + version + '.xlsx', findLegacy: async () => null,
      upload: async version => { uploads++; await new Promise(resolve => setTimeout(resolve, 15)); const id = 'file-v' + version.version; files.set(id, Buffer.from(version.workbook_content)); return id; }
    });
    const context = { parentId: 'local-mock-folder' };
    const first = await Promise.all([service.sync(plan.id, context), service.sync(plan.id, context), service.sync(plan.id, context)]);
    assert.deepEqual(first.map(result => result.version), [1, 1, 1]);
    assert.equal(generated, 1);
    assert.equal(uploads, 1);
    const original = Buffer.from(files.get('file-v1'));
    revision = 2;
    await Promise.all([service.sync(plan.id, context), service.sync(plan.id, context)]);
    assert.equal(await Version.count({ where: { action_plan_id: plan.id } }), 2);
    assert.equal(uploads, 2);
    assert.ok(files.get('file-v1').equals(original));
    assert.equal((await Plan.findByPk(plan.id)).metadata.drive_sync.official_version, 2);
  } finally {
    // Only records belonging to this test's explicitly created ids are removed.
    if (plan) { await Version.destroy({ where: { action_plan_id: plan.id } }); await Plan.destroy({ where: { id: plan.id } }); }
    if (unit) await Unit.destroy({ where: { id: unit.id } });
    if (user) await User.destroy({ where: { id: user.id } });
    await sequelize.close();
  }
});
