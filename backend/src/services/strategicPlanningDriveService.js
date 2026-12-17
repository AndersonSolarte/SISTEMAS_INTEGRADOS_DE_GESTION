const { sequelize } = require('../config/database');
const { withStrategicDriveLock } = require('./strategicDriveLocks');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { google } = require('googleapis');
const { driveMoveParameters } = require('./actionPlanEvidenceLocation');
const { Op } = require('sequelize');
const {
  StrategicEvidence, StrategicSyncJob, StrategicActionItem, StrategicActionPlan,
  StrategicCatalogItem, StrategicTerm, StrategicPlan, StrategicMonitoringPeriod,
  StrategicMinuteVersion, StrategicMeeting, StrategicActionItemVersion, StrategicMonitoringResult
} = require('../models');
const {
  buildActionRepositoryDriveClient,
  ensureActionRepositoryFolder,
  buildPedFolderName,
  compactFolderName,
  repositoryName,
  repositoryPropertyValue,
  REPOSITORY_PROPERTY,
  parsePeriodDate,
  intersectsPeriod
} = require('./actionPlanRepositoryDriveService');
const {
  getActiveIndicators,
  getIndicatorFolderName,
  resolveEvidenceIndicatorKind
} = require('./actionPlanIndicators');

const buildWritableDriveClient = () => {
  return buildActionRepositoryDriveClient();
};

const safeName = (value, max = 80) => String(value || 'SIN-CODIGO').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
  .replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, max) || 'SIN-CODIGO';

const findOrCreateFolder = (drive, parameters) => ensureActionRepositoryFolder(drive, parameters, {
  folders_created: 0, folders_updated: 0, folders_existing: 0
});

const ensureEvidenceFolder = async (drive, evidence, options = {}) => {
  const item = await StrategicActionItem.findByPk(evidence.action_item_id, {
    include: [{
      model: StrategicActionPlan, as: 'actionPlan',
      include: [
        { model: StrategicCatalogItem, as: 'organizationalUnit' },
        { model: StrategicTerm, as: 'term', include: [{ model: StrategicPlan, as: 'strategicPlan' }] }
      ]
    }]
  });
  if (!item) throw new Error('Actividad no encontrada para organizar carpeta de evidencias.');
  const actionPlan = item.actionPlan;
  const term = actionPlan?.term;
  const plan = term?.strategicPlan;
  const rootId = plan?.drive_root_id || process.env.SIAC_PEI_DRIVE_ROOT_ID || process.env.SIAC_ACTION_REPOSITORY_ROOT_ID;
  if (!rootId) throw Object.assign(new Error('Falta SIAC_PEI_DRIVE_ROOT_ID o SIAC_ACTION_REPOSITORY_ROOT_ID en la configuración de Drive.'), { statusCode: 503 });

  // 1. Carpeta PED (ej. "PED 2021-2027")
  const pedFolderName = buildPedFolderName(plan);
  const pedFolder = await findOrCreateFolder(drive, {
    parentId: rootId,
    name: pedFolderName,
    key: `action-repository:ped:${plan?.id || 'default'}`
  });

  // 2. Carpeta Vigencia (ej. "PLANES DE ACCIÓN 2026")
  const yearFolder = await findOrCreateFolder(drive, {
    parentId: pedFolder,
    name: `PLANES DE ACCIÓN ${term.year}`,
    key: `action-repository:term:${term.id}`
  });

  // 3. Carpeta Unidad Organizacional (ej. "DIR-PLAN - DIRECCIÓN DE PLANEACIÓN Y EFECTIVIDAD INSTITUCIONAL")
  const unitCode = actionPlan.organizationalUnit?.code || actionPlan.code;
  const unitName = actionPlan.organizationalUnit?.name || actionPlan.title;
  const planFolderName = compactFolderName(unitCode, unitName, 240);
  const unitScope = `${term.id}:${actionPlan.catalog_item_id || actionPlan.id}`;
  const planFolder = await findOrCreateFolder(drive, {
    parentId: yearFolder,
    name: planFolderName,
    key: `action-repository:unit:${unitScope}`
  });

  // 4. Período / Semestre (ej. "2026-1" o "2026-2")
  const periods = await StrategicMonitoringPeriod.findAll({
    where: { term_id: term.id },
    order: [['position', 'ASC'], ['starts_on', 'ASC']]
  });

  const normalizedPeriods = periods.map((period, index) => {
    const isS1 = (period.code || '').toUpperCase() === 'S1' || /1|prim/i.test(period.name || '') || index === 0;
    return {
      raw: period,
      id: String(period.id),
      code: period.code,
      name: period.name,
      starts_on: isS1 ? `${term.year}-01-01` : `${term.year}-08-01`,
      ends_on: isS1 ? `${term.year}-07-31` : `${term.year}-12-31`,
      index
    };
  });

  let selectedPeriod = null;
  if (evidence.monitoring_period_id) {
    selectedPeriod = normalizedPeriods.find((p) => p.id === String(evidence.monitoring_period_id));
  }
  if (!selectedPeriod) {
    // Si no se especifica período, deducir automáticamente por la fecha configurada para la actividad
    const itemStart = parsePeriodDate(item.starts_on || item.custom_values?.starts_on || item.custom_values?.fecha_inicio || item.fecha_inicio);
    const itemEnd = parsePeriodDate(item.ends_on || item.custom_values?.ends_on || item.custom_values?.fecha_fin || item.fecha_fin || itemStart);
    const dateToCheck = itemEnd || itemStart;
    if (dateToCheck) {
      const month = parseInt(dateToCheck.slice(5, 7), 10); // 1 = Ene, 7 = Jul, 8 = Ago, 12 = Dic
      const periodIdx = month <= 7 ? 0 : Math.min(1, normalizedPeriods.length - 1);
      selectedPeriod = normalizedPeriods[periodIdx] || normalizedPeriods[0];
    } else {
      selectedPeriod = normalizedPeriods[0];
    }
  }

  const periodFolderIdx = selectedPeriod ? selectedPeriod.index + 1 : 1;
  const periodFolderName = `${term.year}-${periodFolderIdx}`;
  const periodKey = selectedPeriod
    ? `action-repository:period:${unitScope}:${selectedPeriod.id}`
    : `action-repository:period:${unitScope}:default`;

  const periodFolder = await findOrCreateFolder(drive, {
    parentId: planFolder,
    name: periodFolderName,
    key: periodKey
  });

  // 5. Si la actividad proviene de Plan de Mejoramiento, crear la subcarpeta intermedia "Plan de Mejoramiento - [Programa]"
  let parentForActivity = periodFolder;
  const pmSubfolderName = item.custom_values?.drive_subfolder
    || (item.custom_values?.pm_programa ? `Plan de Mejoramiento - ${item.custom_values.pm_programa}` : null)
    || (item.custom_values?.source_module === 'plan_mejoramiento' ? 'Plan de Mejoramiento' : null);

  if (pmSubfolderName) {
    const subfolderKey = selectedPeriod
      ? `action-repository:subfolder:${unitScope}:${selectedPeriod.id}:${safeName(pmSubfolderName, 80)}`
      : `action-repository:subfolder:${unitScope}:${safeName(pmSubfolderName, 80)}`;
    parentForActivity = await findOrCreateFolder(drive, {
      parentId: periodFolder,
      name: compactFolderName('', pmSubfolderName, 240),
      key: subfolderKey
    });
  }

  // 6. Carpeta de la ACTIVIDAD con su nombre completo (hasta 240 caracteres)
  const actName = item.activity || item.description || 'ACTIVIDAD';
  const activityFolderName = compactFolderName(item.code, actName, 240);
  const activityKey = selectedPeriod
    ? `action-repository:activity:${item.id}:period:${selectedPeriod.id}`
    : `action-repository:activity:${item.id}`;

  const activityFolderId = await findOrCreateFolder(drive, {
    parentId: parentForActivity,
    name: activityFolderName,
    key: activityKey
  });

  // 7. Subcarpetas dinámicas por indicador según los indicadores activos de la actividad
  const activeIndicators = getActiveIndicators(item);
  const targetKind = resolveEvidenceIndicatorKind(evidence);
  let targetIndicatorFolderId = null;

  for (const ind of activeIndicators) {
    const indFolderName = getIndicatorFolderName(ind);
    const indKey = selectedPeriod
      ? `action-repository:indicator:${item.id}:period:${selectedPeriod.id}:${ind.kind}`
      : `action-repository:indicator:${item.id}:${ind.kind}`;

    const indFolderId = await findOrCreateFolder(drive, {
      parentId: activityFolderId,
      name: indFolderName,
      key: indKey
    });

    if (ind.kind === targetKind || (targetKind === 'resultado' && ind.kind === 'principal')) {
      targetIndicatorFolderId = indFolderId;
    }
  }

  if (options && options.activityOnly) {
    return activityFolderId;
  }

  return targetIndicatorFolderId || activityFolderId;
};

const getActivityDriveFolder = async (actionItemId, periodId = null, indicatorKind = null) => {
  const item = await StrategicActionItem.findByPk(actionItemId, {
    include: [{
      model: StrategicActionPlan, as: 'actionPlan', include: [
        { model: StrategicCatalogItem, as: 'organizationalUnit' },
        { model: StrategicTerm, as: 'term', include: [{ model: StrategicPlan, as: 'strategicPlan' }] }
      ]
    }]
  });
  if (!item) throw new Error('Actividad no encontrada.');
  const drive = buildWritableDriveClient();
  const folderId = await ensureEvidenceFolder(drive, {
    action_item_id: item.id,
    monitoring_period_id: periodId,
    indicator_kind: indicatorKind
  }, { activityOnly: !indicatorKind });
  return {
    folderId,
    folderUrl: `https://drive.google.com/drive/folders/${folderId}`
  };
};

// Garantiza que existan las carpetas en Drive para todos los periodos aplicables a la actividad
// (tanto los históricos de versiones anteriores sin borrarlos, como el nuevo periodo académico migrado)
const ensureActivityFoldersInDrive = async (actionItemId) => {
  const item = await StrategicActionItem.findByPk(actionItemId, {
    include: [
      {
        model: StrategicActionPlan, as: 'actionPlan',
        include: [
          { model: StrategicCatalogItem, as: 'organizationalUnit' },
          { model: StrategicTerm, as: 'term', include: [{ model: StrategicPlan, as: 'strategicPlan' }] }
        ]
      },
      { model: StrategicActionItemVersion, as: 'versions', required: false },
      { model: StrategicEvidence, as: 'evidence', where: { deleted_at: null }, required: false },
      { model: StrategicMonitoringResult, as: 'monitoringResults', required: false }
    ]
  });
  if (!item || !item.actionPlan?.term) return null;

  const drive = buildWritableDriveClient();
  const periods = await StrategicMonitoringPeriod.findAll({
    where: { term_id: item.actionPlan.term_id },
    order: [['position', 'ASC'], ['starts_on', 'ASC']]
  });
  const term = item.actionPlan.term;
  const repoPeriods = periods.map((period, index) => {
    const isS1 = (period.code || '').toUpperCase() === 'S1' || /1|prim/i.test(period.name || '') || index === 0;
    return {
      id: String(period.id),
      code: period.code,
      name: period.name,
      starts_on: isS1 ? `${term.year}-01-01` : `${term.year}-08-01`,
      ends_on: isS1 ? `${term.year}-07-31` : `${term.year}-12-31`,
      index
    };
  });

  const evidencePeriodIds = new Set((item.evidence || []).map((file) => String(file.monitoring_period_id)));
  const monitoringPeriodIds = new Set((item.monitoringResults || []).map((r) => String(r.monitoring_period_id)));
  const historicalPeriods = (item.versions || []).flatMap((v) => {
    const snap = v.snapshot || {};
    return repoPeriods.filter((p) => intersectsPeriod(snap, p));
  });

  const applicablePeriods = repoPeriods.filter((p) =>
    evidencePeriodIds.has(String(p.id)) ||
    monitoringPeriodIds.has(String(p.id)) ||
    historicalPeriods.some((hp) => String(hp.id) === String(p.id)) ||
    intersectsPeriod(item, p)
  );

  const targetPeriods = applicablePeriods.length ? applicablePeriods : repoPeriods;
  const folderResults = [];

  for (const period of targetPeriods) {
    const folderId = await ensureEvidenceFolder(drive, {
      action_item_id: item.id,
      monitoring_period_id: period.id
    }, { activityOnly: true });
    folderResults.push({
      periodId: period.id,
      periodName: period.name,
      folderId,
      folderUrl: `https://drive.google.com/drive/folders/${folderId}`
    });
  }

  return folderResults;
};

const ensureActionPlanFolder = async (drive, actionPlan) => {
  const plan = actionPlan.term?.strategicPlan || await StrategicPlan.findByPk(actionPlan.term?.strategic_plan_id);
  const rootId = plan?.drive_root_id || process.env.SIAC_PEI_DRIVE_ROOT_ID || process.env.SIAC_ACTION_REPOSITORY_ROOT_ID;
  if (!rootId) throw Object.assign(new Error('Falta SIAC_PEI_DRIVE_ROOT_ID o SIAC_ACTION_REPOSITORY_ROOT_ID en la configuración de Drive.'), { statusCode: 503 });
  const pedFolderName = buildPedFolderName(plan);
  const pedFolder = await findOrCreateFolder(drive, { parentId: rootId, name: pedFolderName, key: `action-repository:ped:${plan?.id || 'default'}` });
  const yearFolder = await findOrCreateFolder(drive, { parentId: pedFolder, name: `PLANES DE ACCIÓN ${actionPlan.term?.year || 'VIGENCIA'}`, key: `action-repository:term:${actionPlan.term?.id || 'default'}` });
  const unitCode = actionPlan.organizationalUnit?.code || actionPlan.code;
  const unitName = actionPlan.organizationalUnit?.name || actionPlan.title;
  const planFolderName = compactFolderName(unitCode, unitName, 240);
  const unitScope = `${actionPlan.term_id}:${actionPlan.catalog_item_id || actionPlan.id}`;
  return findOrCreateFolder(drive, { parentId: yearFolder, name: planFolderName, key: `action-repository:unit:${unitScope}` });
};

const getMinutesDriveFolder = async (actionPlanId) => {
  const actionPlan = await StrategicActionPlan.findByPk(actionPlanId, {
    include: [
      { model: StrategicCatalogItem, as: 'organizationalUnit' },
      { model: StrategicTerm, as: 'term', include: [{ model: StrategicPlan, as: 'strategicPlan' }] }
    ]
  });
  if (!actionPlan) throw new Error('Plan de Acción no encontrado.');
  const drive = buildWritableDriveClient();
  const actionFolder = await ensureActionPlanFolder(drive, actionPlan);
  const unitScope = `${actionPlan.term_id}:${actionPlan.catalog_item_id || actionPlan.id}`;
  const folderId = await findOrCreateFolder(drive, {
    parentId: actionFolder,
    name: 'ACTAS DE REUNIÓN',
    key: `action-repository:minutes:${unitScope}`
  });
  return {
    folderId,
    folderUrl: `https://drive.google.com/drive/folders/${folderId}`
  };
};


const syncEvidence = async (evidenceId, options = {}) => {
  const evidence = await StrategicEvidence.findByPk(evidenceId);
  if (!evidence || evidence.deleted_at) return { skipped: true };
  if (!fs.existsSync(evidence.storage_key)) throw new Error(`No existe la copia temporal ${evidence.storage_key}`);
  const drive = buildWritableDriveClient();
  const folderId = await ensureEvidenceFolder(drive, {
    ...evidence.toJSON(),
    indicator_kind: options.indicator_kind || evidence.indicator_kind
  });
  const requestBody = {
    name: safeName(evidence.stored_name, 160),
    appProperties: { siacPeiEvidenceId: String(evidence.id), sha256: evidence.sha256, version: String(evidence.version) }
  };
  const media = { mimeType: evidence.mime_type, body: fs.createReadStream(evidence.storage_key) };
  let file;
  if (evidence.drive_file_id) {
    const existing = await drive.files.get({ fileId: evidence.drive_file_id, fields: 'parents', supportsAllDrives: true });
    file = await drive.files.update({ fileId: evidence.drive_file_id, requestBody, media, ...driveMoveParameters(existing.data.parents, folderId), fields: 'id,md5Checksum,webViewLink,webContentLink', supportsAllDrives: true });
  } else {
    file = await drive.files.create({ requestBody: { ...requestBody, parents: [folderId] }, media, fields: 'id,md5Checksum,webViewLink,webContentLink', supportsAllDrives: true });
  }
  await evidence.update({
    drive_folder_id: folderId,
    drive_file_id: file.data.id,
    drive_md5: file.data.md5Checksum || null,
    sync_status: 'synced',
    synced_at: new Date()
  });

  // Liberar el almacenamiento en disco del servidor: la evidencia física reside en Google Drive
  // y en la base de datos se conserva la ruta/ID para su consulta directa o streaming sin llenar el servidor.
  try {
    if (evidence.storage_key && fs.existsSync(evidence.storage_key)) {
      fs.unlinkSync(evidence.storage_key);
    }
  } catch (cleanErr) {
    console.warn('[StrategicDrive] No se pudo eliminar la copia temporal local tras sincronizar a Drive:', cleanErr.message);
  }

  return {
    id: file.data.id,
    folderId,
    webViewLink: file.data.webViewLink || `https://drive.google.com/file/d/${file.data.id}/view`
  };
};

const writeMinuteDriveMetadata = (minuteId, metadata, fileId) => sequelize.transaction(async transaction => {
  const current = await StrategicMinuteVersion.findByPk(minuteId, { transaction, lock: transaction.LOCK.UPDATE });
  if (!current) return;
  const state = metadata.drive_synced_hash && current.content_hash !== metadata.drive_synced_hash
    ? { ...metadata, drive_sync_status: 'pending' } : metadata;
  await current.update({ ...(fileId !== undefined ? { drive_file_id: fileId } : {}),
    content: { ...(current.content || {}), ...state } }, { transaction });
});

const syncMinute = (minuteId, forceRegenerate = true) => withStrategicDriveLock('minute:' + minuteId, async () => {
  const minute = await StrategicMinuteVersion.findByPk(minuteId, {
    include: [{
      model: StrategicMeeting, as: 'meeting',
      include: [{
        model: StrategicActionPlan, as: 'actionPlan',
        include: [
          { model: StrategicCatalogItem, as: 'organizationalUnit' },
          { model: StrategicTerm, as: 'term', include: [{ model: StrategicPlan, as: 'strategicPlan' }] }
        ]
      }]
    }]
  });
  if (!minute || minute.meeting?.actionPlan?.deleted_at) return { skipped: true };
  const uploadedHash = minute.content_hash;
  const { ensureMinuteFinalPdfBuffer } = require('./strategicMinutePdfService');
  const buffer = await ensureMinuteFinalPdfBuffer(minute, forceRegenerate);
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error('No fue posible preparar el PDF final del acta para sincronización.');
  }
  const drive = buildWritableDriveClient();
  const actionPlan = minute.meeting?.actionPlan;
  const meeting = minute.meeting || {};
  const actionFolder = await ensureActionPlanFolder(drive, actionPlan);
  const folderId = await findOrCreateFolder(drive, {
    parentId: actionFolder,
    name: 'ACTAS DE REUNIÓN',
    key: `action-repository:minutes:${actionPlan.term_id}:${actionPlan.catalog_item_id || actionPlan.id}`
  });

  const meetingDate = meeting.starts_at && !Number.isNaN(new Date(meeting.starts_at).getTime())
    ? new Date(meeting.starts_at).toISOString().slice(0, 10)
    : String(minute.finalized_at || minute.created_at || '').slice(0, 10);
  const minuteTitle = String(meeting.title || minute.content?.title || minute.content?.header?.title || minute.content?.meeting?.title || '').trim();
  const minuteFileName = minuteTitle
    ? `${safeName(minuteTitle, 160)}.pdf`
    : `ACTA_${meetingDate || 'REUNION'}.pdf`;

  const requestBody = {
    name: safeName(minuteFileName, 160),
    appProperties: {
      siacPeiMinuteId: String(minute.id),
      siacActionRepositoryKey: `action-repository:minute:${minute.id}`,
      contentHash: minute.content_hash,
      version: String(minute.version),
      meetingDate: meetingDate,
      meetingType: meeting.type || 'formulation',
      monitoringPeriodId: String(meeting.monitoring_period_id || ''),
      termYear: String(actionPlan?.term?.year || ''),
      actionPlanCode: actionPlan?.code || ''
    }
  };

  const createMediaStream = () => {
    if (minute.final_pdf_storage_key && fs.existsSync(minute.final_pdf_storage_key)) {
      try {
        return fs.createReadStream(minute.final_pdf_storage_key);
      } catch (_) {}
    }
    return Readable.from(buffer);
  };

  let response = null;
  let storageQuotaLimited = false;
  let existingFileId = minute.drive_file_id;
  if (!existingFileId) {
    const recovered = await drive.files.list({
      q: `trashed=false and (appProperties has { key='siacPeiMinuteId' and value='${String(minute.id).replace(/'/g, "\\'")}' } or appProperties has { key='siacActionRepositoryKey' and value='action-repository:minute:${String(minute.id).replace(/'/g, "\\'")}' })`,
      fields: 'files(id)', pageSize: 10, orderBy: 'createdTime', supportsAllDrives: true, includeItemsFromAllDrives: true
    });
    existingFileId = recovered.data.files?.[0]?.id;
  }
  try {
    if (existingFileId) {
      try {
        const existing = await drive.files.get({ fileId: existingFileId, fields: 'id,parents,trashed', supportsAllDrives: true });
        const currentParents = existing.data?.parents || [];
        const hasParent = currentParents.includes(folderId);
        response = await drive.files.update({
          fileId: existingFileId,
          ...(hasParent ? {} : { addParents: folderId, ...(currentParents.length ? { removeParents: currentParents.join(',') } : {}) }),
          requestBody: { ...requestBody, trashed: false },
          media: { mimeType: 'application/pdf', body: createMediaStream() },
          fields: 'id,webViewLink',
          supportsAllDrives: true
        });
      } catch (error) {
        if (Number(error.response?.status || error.code) !== 404) throw error;
        response = await drive.files.create({
          requestBody: { ...requestBody, parents: [folderId] },
          media: { mimeType: 'application/pdf', body: createMediaStream() },
          fields: 'id,webViewLink',
          supportsAllDrives: true
        });
      }
    } else {
      response = await drive.files.create({
        requestBody: { ...requestBody, parents: [folderId] },
        media: { mimeType: 'application/pdf', body: createMediaStream() },
        fields: 'id,webViewLink',
        supportsAllDrives: true
      });
    }
  } catch (fileErr) {
    const msg = String(fileErr?.response?.data?.error?.message || fileErr?.message || '');
    if (msg.includes('storage quota') || msg.includes('Service Accounts do not have storage quota')) {
      console.warn(`[Drive Quota Notice]: La cuenta de servicio no tiene cuota propia al subir el acta PDF "${minuteFileName}". La carpeta permanece creada y lista en Drive.`);
      storageQuotaLimited = true;
      await writeMinuteDriveMetadata(minute.id, { drive_folder_id: folderId,
        drive_folder_url: `https://drive.google.com/drive/folders/${folderId}`, storage_quota_limited: true,
        drive_sync_status: 'error', drive_sync_error: 'Drive no dispone de cuota para subir el PDF con la cuenta configurada.' });
      throw Object.assign(new Error('No se pudo subir el acta a Drive: la cuenta configurada no dispone de cuota de almacenamiento.'), { code: 'DRIVE_STORAGE_QUOTA' });
    } else {
      throw fileErr;
    }
  }

  const folderWebViewLink = `https://drive.google.com/drive/folders/${folderId}`;
  const fileId = response?.data?.id || null;
  if (!fileId) throw new Error('Drive no confirmó el archivo PDF del acta. La sincronización permanece pendiente.');
  const webViewLink = response?.data?.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
  const updatedContent = {
    drive_folder_id: folderId,
    drive_folder_url: folderWebViewLink,
    drive_file_id: fileId,
    drive_file_url: webViewLink,
    storage_quota_limited: storageQuotaLimited,
    drive_synced_hash: uploadedHash, drive_synced_at: new Date().toISOString(),
    drive_sync_status: 'synced', drive_sync_error: null
  };
  await writeMinuteDriveMetadata(minute.id, updatedContent, fileId);
  return {
    id: fileId,
    created: !existingFileId,
    folderId,
    fileName: minuteFileName,
    webViewLink,
    folderWebViewLink,
    storageQuotaLimited
  };
});

const enqueueSync = async ({ entityType = 'evidence', entityId, operation = 'upsert', payload = {}, createdBy = null }) => {
  return withStrategicDriveLock(`queue:${entityType}:${entityId}:${operation}`, async () => {
    const existing = await StrategicSyncJob.findOne({ where: { entity_type: entityType, entity_id: entityId, operation,
      status: { [Op.in]: entityType === 'minute' ? ['queued'] : ['queued', 'processing'] } } });
    if (existing && entityType === 'minute') await existing.update({ next_attempt_at: null });
    return existing || StrategicSyncJob.create({ entity_type: entityType, entity_id: entityId, operation, payload, created_by: createdBy });
  });
};

const requestMinuteDriveSync = async (minuteId, createdBy = null) => {
  const job = await enqueueSync({ entityType: 'minute', entityId: minuteId, createdBy });
  await writeMinuteDriveMetadata(minuteId, { drive_sync_status: 'pending', drive_sync_error: null });
  setImmediate(() => processOneSyncJob(job.id).catch(error => console.warn('[Minute Drive] Reintento persistido:', error.message)));
  return job;
};

// Consolida varios cambios cercanos del mismo año en una sola sincronización.
// Si ya hay un trabajo procesándose, conserva además uno pendiente para no perder
// los cambios que hayan ocurrido mientras Drive estaba siendo actualizado.
const enqueueActionRepositorySync = async ({ termId, reason = 'data_changed', createdBy = null, transaction = null }) => {
  if (!termId) return null;
  const options = transaction ? { transaction } : {};
  const queued = await StrategicSyncJob.findOne({
    where: { entity_type: 'action_repository_term', entity_id: termId, operation: 'refresh', status: 'queued' },
    order: [['created_at', 'DESC']], ...options,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {})
  });
  const nextAttemptAt = new Date(Date.now() + Number(process.env.SIAC_ACTION_REPOSITORY_DEBOUNCE_MS || 8000));
  if (queued) {
    const reasons = Array.from(new Set([...(queued.payload?.reasons || []), reason])).slice(-20);
    await queued.update({ payload: { ...(queued.payload || {}), reasons, last_change_at: new Date().toISOString() }, next_attempt_at: nextAttemptAt }, options);
    return queued;
  }
  return StrategicSyncJob.create({
    entity_type: 'action_repository_term', entity_id: termId, operation: 'refresh', status: 'queued',
    next_attempt_at: nextAttemptAt,
    payload: { reasons: [reason], last_change_at: new Date().toISOString() }, created_by: createdBy
  }, options);
};

const activeMinuteJobs = new Set();
const processOneSyncJob = async (jobId = null, minuteId = null) => {
  const now = new Date();
  const job = await sequelize.transaction(async transaction => {
    const row = await StrategicSyncJob.findOne({
      where: { ...(jobId ? { id: jobId } : {}), ...(minuteId ? { entity_type: 'minute', entity_id: minuteId } : {}), [Op.or]: [
        { status: 'queued', [Op.or]: [{ next_attempt_at: null }, { next_attempt_at: { [Op.lte]: now } }] },
        { status: 'processing', leased_until: { [Op.lt]: now } }
      ] }, order: [['created_at', 'ASC']], transaction, lock: transaction.LOCK.UPDATE, skipLocked: true
    });
    if (!row || (row.entity_type === 'minute' && activeMinuteJobs.has(String(row.entity_id)))) return null;
    await row.update({ status: 'processing', leased_until: new Date(Date.now() + 5 * 60 * 1000), attempts: Number(row.attempts || 0) + 1, progress: 10 }, { transaction });
    return row;
  });
  if (!job) return false;
  if (job.entity_type === 'minute') activeMinuteJobs.add(String(job.entity_id));
  try {
    let result = null;
    if (job.entity_type === 'evidence') result = await syncEvidence(job.entity_id);
    else if (job.entity_type === 'minute') result = await syncMinute(job.entity_id);
    else if (job.entity_type === 'action_repository_term') {
      // Importación diferida para mantener independientes ambos servicios Drive.
      const { syncActionPlanRepositoryTerm } = require('./actionPlanRepositoryDriveService');
      result = await syncActionPlanRepositoryTerm(job.entity_id);
    }
    else throw new Error(`Tipo de sincronización no soportado: ${job.entity_type}`);
    await job.update({
      status: 'completed', progress: 100, completed_at: new Date(), leased_until: null, error_message: null,
      payload: { ...(job.payload || {}), result, synchronized_at: new Date().toISOString() }
    });
  } catch (error) {
    const attempts = Number(job.attempts || 1);
    await job.update({
      status: attempts >= 8 ? 'failed' : 'queued', progress: 0, leased_until: null,
      next_attempt_at: new Date(Date.now() + Math.min(60, 2 ** attempts) * 60 * 1000),
      error_message: String(error.message || error).slice(0, 4000)
    });
    const evidence = job.entity_type === 'evidence' ? await StrategicEvidence.findByPk(job.entity_id) : null;
    if (evidence) await evidence.update({ sync_status: attempts >= 8 ? 'failed' : 'pending' });
    if (job.entity_type === 'minute') await writeMinuteDriveMetadata(job.entity_id, {
      drive_sync_status: 'error', drive_sync_error: 'La subida a Drive está pendiente. Se reintentará automáticamente.'
    });
  } finally {
    if (job.entity_type === 'minute') {
      activeMinuteJobs.delete(String(job.entity_id));
      setImmediate(() => processOneSyncJob(null, job.entity_id).catch(error => console.warn('[Minute Drive] Reintento pendiente:', error.message)));
    }
  }
  return true;
};

let workerTimer = null;
const startStrategicPlanningSyncWorker = () => {
  if (workerTimer || String(process.env.SIAC_PEI_SYNC_WORKER_ENABLED || 'true').toLowerCase() === 'false') return;
  const tick = async () => {
    try {
      let count = 0;
      while (count < 5 && await processOneSyncJob()) count += 1;
    } catch (error) {
      console.error('Error en trabajador PEI/Drive:', error.message);
    }
  };
  workerTimer = setInterval(tick, Number(process.env.SIAC_PEI_SYNC_INTERVAL_MS || 30000));
  workerTimer.unref?.();
  setTimeout(tick, 1500).unref?.();
};

const reconcileTerm = async (termId, createdBy) => {
  const plans = await StrategicActionPlan.findAll({ where: { term_id: termId, deleted_at: null }, attributes: ['id'] });
  const items = await StrategicActionItem.findAll({ where: { action_plan_id: { [Op.in]: plans.map((p) => p.id) }, deleted_at: null }, attributes: ['id'] });
  const evidence = items.length ? await StrategicEvidence.findAll({ where: { action_item_id: { [Op.in]: items.map((i) => i.id) }, deleted_at: null } }) : [];
  const pending = evidence.filter((file) => file.sync_status !== 'synced');
  for (const file of pending) await enqueueSync({ entityId: file.id, createdBy, payload: { reconciliation: true } });
  return { total: evidence.length, pending: pending.length };
};

module.exports = { buildWritableDriveClient, enqueueSync, requestMinuteDriveSync, enqueueActionRepositorySync, syncEvidence, syncMinute, reconcileTerm, processOneSyncJob, startStrategicPlanningSyncWorker, safeName, getActivityDriveFolder, ensureActivityFoldersInDrive, getMinutesDriveFolder };
