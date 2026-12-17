const express = require('express');
const multer = require('multer');
const { auth } = require('../middlewares/auth');
const { requireStrategicPermission: permit } = require('../middlewares/strategicPlanningPermission');
const { actionPlanReadAccess } = require('../middlewares/actionPlanReadAccess');
const c = require('../controllers/strategicPlanningController');
const notebook = require('../controllers/actionPlanNotebookController');
const annualProjection = require('../controllers/annualActionPlanController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: Number(process.env.SIAC_PEI_MAX_UPLOAD_BYTES || 25 * 1024 * 1024) } });

router.use(auth);
router.use((req, res, next) => {
  require('../services/actionPlanChatPrivacy').protectChatMetadata(req.body);
  const originalJson = res.json.bind(res);
  res.json = payload => originalJson(require('../services/actionPlanChatPrivacy').filterChatPayload(payload, req.user));
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        require('../services/strategicPlanningStatsService').invalidateStatsCache();
      }
    });
  }
  next();
});
router.get('/bootstrap', permit(), c.bootstrap);
router.get('/annual-projections', annualProjection.list);
router.post('/annual-projections/:id/review', annualProjection.review);
router.get('/action-plans/:id/notebook', notebook.getNotebook);
router.put('/action-plans/:id/notebook', notebook.saveNotebook);
router.get('/plans', permit('pei_consulta_ejecutiva'), c.listPlans);
router.post('/plans', permit('pei_configurar'), c.createPlan);
router.patch('/plans/:id', permit('pei_configurar'), c.updatePlan);
router.delete('/plans/:id', permit('pei_configurar'), c.deletePlan);
router.post('/plans/:planId/levels', permit('pei_configurar'), c.createLevel);
router.patch('/plans/:planId/levels/:levelId', permit('pei_configurar'), c.updateLevel);
router.delete('/plans/:planId/levels/:levelId', permit('pei_configurar'), c.deleteLevel);
router.get('/plans/:planId/structure', permit(), c.listStructure);
router.post('/plans/:planId/elements', permit('pei_configurar'), c.createElement);
router.patch('/plans/:planId/elements/:elementId', permit('pei_configurar'), c.updateElement);
router.delete('/plans/:planId/elements/:elementId', permit('pei_configurar'), c.deleteElement);
router.post('/plans/:planId/apply-institutional-template', permit('pei_configurar'), c.applyInstitutionalTemplate);
router.post('/plans/:planId/fields/presets/institutional-policies', permit('pei_configurar'), c.createInstitutionalPolicyFields);
router.post('/plans/:planId/fields', permit('pei_configurar'), c.createFieldDefinition);
router.put('/plans/:planId/fields/reorder', permit('pei_configurar'), c.reorderFieldDefinitions);
router.patch('/plans/:planId/fields/:fieldId', permit('pei_configurar'), c.updateFieldDefinition);
router.delete('/plans/:planId/fields/:fieldId', permit('pei_configurar'), c.deleteFieldDefinition);
router.post('/plans/:planId/field-schema/preview', permit('pei_configurar'), upload.single('file'), c.previewFieldSchema);
router.post('/field-schema-imports/:importId/confirm', permit('pei_configurar'), c.confirmFieldSchema);
router.post('/plans/:planId/catalog-items', permit('pei_configurar'), c.upsertCatalog);
router.patch('/plans/:planId/catalog-items/:itemId', permit('pei_configurar'), c.updateCatalog);
router.delete('/plans/:planId/catalog-items/:itemId', permit('pei_configurar'), c.deleteCatalog);
router.get('/plans/:planId/reference-template', permit('pei_configurar'), c.downloadReferenceTemplate);
router.post('/plans/:planId/reference-imports/preview', permit('pei_configurar'), upload.single('file'), c.referencePreview);
router.post('/reference-imports/:importId/confirm', permit('pei_configurar'), c.referenceConfirm);
router.get('/plans/:planId/leader-options', permit('pei_formular'), c.leaderOptions);
router.get('/plans/:planId/participant-lookup', permit('pei_formular'), c.lookupMeetingParticipant);
router.get('/plans/:planId/participant-search', permit('pei_formular'), c.searchMeetingParticipants);
router.get('/plans/:planId/term-dependencies', permit(), c.termDependencies);
router.get('/terms/:termId/dependencies-template', permit('pei_configurar'), c.downloadTermDependencyTemplate);
router.post('/terms/:termId/dependencies-import/preview', permit('pei_configurar'), upload.single('file'), c.termDependencyPreview);
router.post('/term-dependency-imports/:importId/confirm', permit('pei_configurar'), c.termDependencyConfirm);
router.post('/terms/:termId/dependencies', permit('pei_configurar'), c.createTermDependency);
router.delete('/terms/:termId/dependencies/:assignmentId', permit('pei_configurar'), c.deleteTermDependency);
router.post('/plans/:planId/terms', permit('pei_configurar'), c.createTerm);
router.patch('/terms/:termId', permit('pei_configurar'), c.updateTerm);
router.delete('/terms/:termId', permit('pei_configurar'), c.deleteTerm);

router.get('/action-plans', permit(), c.listActionPlans);
router.get('/my-action-plans', permit(), c.getMyActionPlans);
router.post('/action-plans', permit('pei_formular'), c.createActionPlan);
router.get('/action-plans/:id', permit(), actionPlanReadAccess, c.getActionPlan);
router.patch('/action-plans/:id', permit('pei_formular'), c.updateActionPlan);
router.put('/action-plans/:id/stage1-timeline', permit('pei_formular'), c.updateStage1Timeline);
router.delete('/action-plans/:id', permit('pei_formular'), c.deleteActionPlan);
router.post('/terms/:termId/action-plans/bulk-delete', permit('pei_formular'), c.bulkDeleteActionPlans);
router.post('/terms/:termId/action-plans/bulk-create', permit('pei_formular'), c.bulkCreateActionPlans);
router.post('/action-plans/:id/items', permit('pei_formular'), c.addActionItem);
router.get('/action-plans/:id/activity-suggestions', permit(), c.searchActivitySuggestions);
router.get('/action-plans-activities/suggestions', permit(), c.searchActivitySuggestions);
router.get('/action-plans/:id/items-template', permit('pei_formular'), c.downloadDynamicItemTemplate);
router.post('/action-plans/:id/items-import/preview', permit('pei_formular'), upload.single('file'), c.previewDynamicItems);
router.post('/action-items-imports/:importId/confirm', permit('pei_formular'), c.confirmDynamicItems);
router.patch('/action-plans/:id/items/:itemId', permit('pei_formular'), c.updateActionItem);
router.get('/action-plans/:id/activity-changes', permit(), c.listActionItemChanges);
router.post('/action-plans/:id/items/:itemId/changes/:requestId/approve', permit(), c.approveActionItemChange);
router.delete('/action-plans/:id/items/:itemId', permit('pei_formular'), c.deleteActionItem);
router.post('/action-plans/:id/items/:itemId/replicate', permit('pei_formular'), c.replicateActionItem);
router.post('/action-plans/:id/items/:itemId/leader-feedback', permit(), c.reviewExecutionActionItem);
router.post('/action-plans/:id/transitions', permit(), c.transitionActionPlan);
router.post('/action-plans/:id/chat-messages', permit(), c.sendActionPlanChatMessage);
router.post('/action-plans/:id/chat-clear', permit(), c.clearActionPlanChat);
router.post('/action-plans/:id/transfer-leader', permit('pei_formular'), c.transferLeader);
router.get('/action-plans/:id/export', permit(), actionPlanReadAccess, c.exportActionPlan);
router.post('/action-plans/:id/sync-drive-excel', permit('pei_formular'), c.syncPlanDriveExcel);
router.put('/action-items/:itemId/monitoring/:periodId', permit('pei_seguimiento'), c.saveMonitoring);

router.get('/action-plans/:id/calendar', permit(), c.getPlanCalendarSchedule);
router.get('/action-plans/:id/calendar/upcoming', permit(), c.listPlanUpcomingCalendar);
router.post('/action-plans/:id/calendar/connect', permit('pei_formular', 'pei_seguimiento'), c.startPlanCalendarConnect);
router.delete('/action-plans/:id/calendar/connection', permit('pei_formular', 'pei_seguimiento'), c.disconnectPlanCalendar);
router.post('/action-plans/:id/calendar/availability', permit('pei_formular', 'pei_seguimiento'), c.checkPlanCalendarAvailability);
router.post('/action-plans/:id/calendar/suggestions', permit('pei_formular', 'pei_seguimiento'), c.suggestPlanCalendarSlots);
router.put('/action-plans/:id/calendar', permit('pei_formular', 'pei_seguimiento'), c.savePlanCalendarSchedule);
router.delete('/action-plans/:id/calendar', permit('pei_formular', 'pei_seguimiento'), c.cancelPlanCalendarSchedule);

router.post('/action-plans/:id/meetings', permit('pei_formular'), c.createMeeting);
router.put('/meetings/:meetingId', permit('pei_formular'), c.updateMeeting);
router.post('/action-plans/:id/improve-minute-text', permit('pei_formular'), c.improveMinuteText);
router.post('/action-plans/:id/generate-minute-summary', permit('pei_formular'), c.generateMinuteSummary);
router.post('/meetings/:meetingId/minutes', permit('pei_formular'), c.createMinuteVersion);
router.post('/minutes/:minuteId/proposals', permit(), c.addProposal);
router.patch('/minute-proposals/:proposalId', permit('pei_formular'), c.resolveProposal);
router.post('/minutes/:minuteId/publish', permit('pei_formular'), c.publishMinute);
router.post('/minutes/:minuteId/sign-internal', permit(), c.signInternal);
router.post('/minutes/:minuteId/account-signing', permit(), c.accountMinuteSigning);
router.post('/minutes/:minuteId/finalize', permit('pei_formular'), c.finalizeMinute);
router.get('/minutes/:minuteId/word', permit(), c.downloadMinuteWord);
router.get('/minutes/:minuteId/pdf', permit(), c.downloadMinutePdf);
router.post('/my-signature', permit(), c.registerUserSignature);

router.get('/notifications', permit(), c.listStrategicNotifications);
router.post('/notifications/:id/read', permit(), c.markStrategicNotificationRead);
router.post('/notifications/read-all', permit(), c.markAllStrategicNotificationsRead);

router.post('/action-items/:itemId/evidence', permit('pei_seguimiento'), upload.single('file'), c.uploadEvidence);
router.get('/action-items/:itemId/drive-folder', permit(), c.getActionItemDriveFolder);
router.get('/action-plans/:id/minutes-folder', permit(), c.getActionPlanMinutesDriveFolder);
router.get('/evidence/:evidenceId/download', permit(), c.downloadEvidence);
router.post('/evidence/:evidenceId/retry', permit('pei_drive'), c.retrySync);
router.post('/terms/:termId/reconcile', permit('pei_drive'), c.reconcile);
router.post('/terms/:termId/action-repository/sync', permit('pei_drive'), c.syncActionRepository);
router.post('/terms/:termId/close', permit('pei_configurar', 'pei_drive'), c.closeTerm);
router.get('/sync-jobs', permit('pei_drive'), c.listSyncJobs);

router.post('/budget-imports/preview', permit('pei_presupuesto'), upload.single('file'), c.previewBudget);
router.post('/budget-imports/:importId/confirm', permit('pei_presupuesto'), c.confirmBudget);
router.post('/budget-imports/:importId/reverse', permit('pei_presupuesto'), c.reverseBudget);
router.post('/historical-imports/preview', permit('pei_configurar'), upload.single('file'), c.previewHistorical);
router.post('/historical-imports/:importId/confirm', permit('pei_configurar'), c.confirmHistorical);
router.get('/analytics', permit('pei_consulta_ejecutiva'), c.analytics);
router.get('/statistics', permit(), c.getPedLiveStatistics);
router.get('/audit', permit('pei_auditoria'), c.listAudit);

module.exports = router;
