const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

test('local workbook versions preserve full snapshots and legacy files; retries do not overwrite or increment', { skip: process.env.RUN_WORKBOOK_VERSION_DB_TESTS !== '1' }, async () => {
  const { sequelize } = require('../config/database');
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host), 'Local database only');
  const { StrategicActionPlan: Plan, StrategicOfficialWorkbookVersion: Version, StrategicTerm: Term, StrategicCatalogItem: Unit, User } = require('../models');
  await Version.sync();
  const transaction = await sequelize.transaction();
  let planId;
  try {
    const token = crypto.randomUUID().slice(0, 8);
    const user = await User.create({ nombre: 'Workbook fixture', username: 'workbook-' + token, email: 'workbook-' + token + '@example.invalid', password: crypto.randomUUID(), role: 'administrador', estado: 'activo' }, { transaction });
    const term = await Term.findOne({ where: { year: 2026 }, transaction });
    const unit = await Unit.create({ strategic_plan_id: term.strategic_plan_id, catalog_type: 'organizational_unit', code: 'R98' + Date.now().toString().slice(-7), name: 'Workbook fixture' }, { transaction });
    const plan = await Plan.create({ term_id: term.id, catalog_item_id: unit.id, code: 'TEST-WORKBOOK-' + token,
      title: 'Workbook fixture', created_by: user.id, metadata: { keep: 'unrelated', drive_sync: { official_file_id: 'legacy', official_file_name: 'Original.xlsx' } } }, { transaction });
    planId = plan.id;
    let data = { planData: { anio: 2026, codigoPlan: plan.code, responsable: 'Fixture' }, actividades: [{ actividad: 'Actividad A completa', indicador: 'Indicador A', meta: '10' }, { actividad: 'Actividad B completa', meta: '20' }], corresponsabilidades: [] };
    const stored = new Map([['legacy', Buffer.from('untouched original')]]);
    let generated = 0, uploads = 0, failure = false, quota = false;
    const { createOfficialWorkbookVersionService } = require('./officialWorkbookVersionService');
    const service = createOfficialWorkbookVersionService({ sequelize: { transaction: work => sequelize.transaction({ transaction }, work) }, Plan, Version,
      loadData: async () => JSON.parse(JSON.stringify(data)), generate: async payload => { generated++; return require('./planAccionExportService').generatePlanAccionBuffer(payload); },
      fileName: (source, payload, number) => `${source.code}_${payload.planData.anio}_V${number}.xlsx`, findLegacy: async () => null,
      upload: async version => { uploads++; if (failure) throw new Error('Simulated Drive failure'); if (quota) return null;
        const id = 'v' + version.version; stored.set(id, Buffer.from(version.workbook_content)); return id; }
    });
    const context = { parentId: 'folder' };
    const second = await service.sync(plan.id, context);
    assert.equal(second.version, 2);
    assert.equal(generated, 1);
    assert.equal(stored.get('legacy').toString(), 'untouched original');
    assert.equal((await Version.findOne({ where: { action_plan_id: plan.id, version: 1 }, transaction })).adopted_legacy, true);
    const v2 = Buffer.from(stored.get('v2'));
    const workbook = new (require('exceljs').Workbook)();
    await workbook.xlsx.load(v2);
    const text = workbook.worksheets.flatMap(sheet => { const values = []; sheet.eachRow(row => values.push(JSON.stringify(row.values))); return values; }).join('\n');
    assert.ok(text.includes('Actividad A completa') && text.includes('Actividad B completa'), 'Each file includes all activities');
    data = { corresponsabilidades: data.corresponsabilidades, actividades: data.actividades, planData: data.planData };
    await service.sync(plan.id, context);
    assert.equal(generated, 1);
    assert.equal(uploads, 1);
    data.actividades[0].actividad = 'Actividad A aprobada';
    const third = await service.sync(plan.id, context);
    assert.equal(third.version, 3);
    assert.ok(stored.get('v2').equals(v2));
    await workbook.xlsx.load(stored.get('v3'));
    const thirdText = workbook.worksheets.flatMap(sheet => { const values = []; sheet.eachRow(row => values.push(JSON.stringify(row.values))); return values; }).join('\n');
    assert.ok(thirdText.includes('Actividad A aprobada') && thirdText.includes('Actividad B completa'));
    assert.equal((await Plan.findByPk(plan.id, { transaction })).metadata.drive_sync.official_version, 3);
    data.actividades[1].meta = '30';
    failure = true;
    await assert.rejects(service.sync(plan.id, context), /Simulated Drive failure/);
    const beforeRetry = await Version.findOne({ where: { action_plan_id: plan.id, version: 4 }, transaction });
    assert.ok(beforeRetry.workbook_content.length);
    assert.equal(beforeRetry.drive_file_id, null);
    assert.equal((await Plan.findByPk(plan.id, { transaction })).metadata.drive_sync.official_version, 3);
    assert.equal((await Plan.findByPk(plan.id, { transaction })).metadata.drive_sync.pending_version, 4);
    const generatedBeforeRetry = generated;
    failure = false;
    assert.equal((await service.sync(plan.id, context)).version, 4);
    assert.equal(generated, generatedBeforeRetry);
    assert.ok(stored.get('v4').equals(beforeRetry.workbook_content));
    data.actividades[1].meta = '40';
    quota = true;
    assert.equal((await service.sync(plan.id, context)).synchronized, false);
    const pending = (await Plan.findByPk(plan.id, { transaction })).metadata;
    assert.equal(pending.drive_sync.official_version, 4);
    assert.equal(pending.drive_sync.pending_version, 5);
    assert.equal(pending.keep, 'unrelated');
    quota = false;
    assert.equal((await service.sync(plan.id, context)).version, 5);
    assert.equal(await Version.count({ where: { action_plan_id: plan.id }, transaction }), 5);
    data.actividades[1].meta = '50';
    failure = true;
    await assert.rejects(service.sync(plan.id, context), /Simulated Drive failure/);
    data.actividades[1].meta = '60';
    failure = false;
    assert.equal((await service.sync(plan.id, context)).version, 7);
    assert.ok(stored.has('v6') && stored.has('v7'), 'Recovery also uploads intermediate snapshots created during an outage');
    assert.equal(await Version.count({ where: { action_plan_id: plan.id, drive_file_id: null }, transaction }), 0);
    const [nextTerm] = await Term.findOrCreate({ where: { strategic_plan_id: term.strategic_plan_id, year: 2027 }, defaults: { name: '2027', starts_on: '2027-01-01', ends_on: '2027-12-31' }, transaction });
    const other = await Plan.create({ term_id: nextTerm.id, catalog_item_id: unit.id, code: 'TEST-OTHER-' + token, title: 'Other year', created_by: user.id }, { transaction });
    data = { ...data, planData: { ...data.planData, anio: 2027, codigoPlan: other.code } };
    assert.equal((await service.sync(other.id, context)).version, 1);
    assert.equal(await Version.count({ where: { action_plan_id: plan.id }, transaction }), 7);
  } finally {
    await transaction.rollback();
    if (planId) assert.equal(await Version.count({ where: { action_plan_id: planId } }), 0);
    await sequelize.close();
  }
});
