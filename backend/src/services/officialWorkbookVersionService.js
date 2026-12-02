const crypto = require('crypto');
const { Op } = require('sequelize');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const stable = value => JSON.stringify(value == null ? null : value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.map(item => JSON.parse(stable(item)))
  : typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, JSON.parse(stable(value[key]))])) : value);

function createOfficialWorkbookVersionService({ sequelize, Plan, Version, loadData, generate, findLegacy, upload, fileName }) {
  async function prepare(planId, context = {}) {
    return sequelize.transaction(async transaction => {
      const plan = await Plan.findByPk(planId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!plan || plan.deleted_at) throw Object.assign(new Error('Plan de Acción no encontrado.'), { statusCode: 404 });
      const data = await loadData(planId, transaction);
      const dataHash = hash(stable(data));
      let latest = await Version.findOne({ where: { action_plan_id: planId }, order: [['version', 'DESC']], transaction });
      if (!latest) {
        const old = plan.metadata?.drive_sync || {};
        const legacy = old.official_file_id ? { id: old.official_file_id, name: old.official_file_name } : context.drive ? await findLegacy(plan, context) : null;
        if (legacy?.id) latest = await Version.create({ action_plan_id: planId, version: 1, adopted_legacy: true,
          file_name: legacy.name || `DIR-PE-FR-003_${plan.code}.xlsx`, drive_file_id: legacy.id, synced_at: old.synced_at || new Date() }, { transaction });
      }
      if (latest?.data_hash === dataHash) return latest;
      const number = (latest?.version || 0) + 1;
      const buffer = Buffer.from(await generate(data));
      const created = await Version.create({ action_plan_id: planId, version: number, data_hash: dataHash, file_hash: hash(buffer),
        file_name: fileName(plan, data, number), workbook_content: buffer }, { transaction });
      await plan.update({ metadata: { ...plan.metadata, drive_sync: { ...plan.metadata?.drive_sync, pending_version: number } } }, { transaction });
      return created;
    });
  }

  async function sync(planId, context) {
    const reserved = await prepare(planId, context);
    // A second lock serializes uploads across workers, without losing a reserved
    // snapshot if Drive succeeds but the metadata transaction must be retried.
    return sequelize.transaction(async transaction => {
      const plan = await Plan.findByPk(planId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!plan || plan.deleted_at) throw Object.assign(new Error('Plan de Acción no encontrado.'), { statusCode: 404 });
      const publish = async version => {
        const current = plan.metadata?.drive_sync || {};
        if (Number(current.official_version || 0) <= version.version) {
          await plan.update({ metadata: { ...plan.metadata, drive_sync: { ...current,
            official_version: version.version, official_file_id: version.drive_file_id, official_file_name: version.file_name,
            folder_id: context.parentId, folder_name: 'PLAN DE ACCIÓN OFICIAL DIR-PE-FR-003',
            synced_at: version.synced_at, hash: version.file_hash, storage_quota_limited: false,
            pending_version: Number(current.pending_version || 0) > version.version ? current.pending_version : null } } }, { transaction });
        }
      };
      const pending = await Version.findAll({ where: { action_plan_id: planId, drive_file_id: null, version: { [Op.lte]: reserved.version } }, order: [['version', 'ASC']], transaction });
      for (const version of pending) {
        const fileId = await upload(version, context);
        if (!fileId) {
          await plan.update({ metadata: { ...plan.metadata, drive_sync: { ...plan.metadata?.drive_sync, pending_version: reserved.version, storage_quota_limited: true } } }, { transaction });
          return { synchronized: false, storageQuotaLimited: true, version: reserved.version };
        }
        await version.update({ drive_file_id: fileId, synced_at: new Date() }, { transaction });
        await publish(version);
      }
      const version = await Version.findByPk(reserved.id, { transaction });
      await publish(version);
      return { synchronized: true, version: version.version, fileId: version.drive_file_id, fileName: version.file_name,
        folderId: context.parentId, folderUrl: `https://drive.google.com/drive/folders/${context.parentId}`, syncedAt: version.synced_at };
    });
  }
  return { prepare, sync };
}

module.exports = { createOfficialWorkbookVersionService };
