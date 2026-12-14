const express = require('express');
const controller = require('../controllers/meetingMinuteController');
const { auth, hasAnyRoleOrModulePermission } = require('../middlewares/auth');
const { publicLimiter } = require('../middlewares/security');
const { ROLES } = require('../constants/roles');

const router = express.Router();
const sharedDraft = require('../controllers/strategicDraftController');
router.get('/action-plan-drafts', auth, sharedDraft.list);
router.get('/action-plan-drafts/:id', auth, sharedDraft.get);
router.patch('/action-plan-drafts/:id', auth, sharedDraft.update);

router.get('/attendance/:token', publicLimiter, controller.getAttendanceInvitation);
router.post('/attendance/:token/present', publicLimiter, controller.confirmAttendance);
router.get('/public/:token', publicLimiter, controller.publicMinute);
router.post('/public/:token/google-access', publicLimiter, controller.googleSigningAccess);
router.post('/public/:token/sign', publicLimiter, controller.sign);
router.get('/calendar-connection/callback', publicLimiter, controller.calendarOAuthCallback);

router.get('/config', auth, controller.getConfig);
router.patch('/config', auth, controller.updateConfig);
router.get('/participants/lookup', auth, controller.lookupParticipant);
router.get('/participants/search', auth, controller.searchParticipants);
router.get('/students/lookup', auth, controller.lookupEnrolledStudent);
router.get('/locations', auth, controller.listMeetingLocations);
router.get('/calendar/upcoming', auth, controller.listUpcomingCalendarSchedules);
router.get('/next-number', auth, controller.getNextCouncilMinuteNumber);
router.get('/statistics', auth, hasAnyRoleOrModulePermission({
  roles: [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA, ROLES.GESTION_INFORMACION, ROLES.GESTION_PROCESOS],
  moduleKeys: ['gestion_procesos', 'estadisticas_formatos', 'estadistica_documental']
}), controller.getStatistics);
router.get('/statistics/:id/pdf', auth, hasAnyRoleOrModulePermission({
  roles: [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA, ROLES.GESTION_INFORMACION, ROLES.GESTION_PROCESOS],
  moduleKeys: ['gestion_procesos', 'estadisticas_formatos', 'estadistica_documental']
}), controller.downloadArchivedPdf);
router.post('/statistics/:id/resend-pending', auth, hasAnyRoleOrModulePermission({
  roles: [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA, ROLES.GESTION_INFORMACION, ROLES.GESTION_PROCESOS],
  moduleKeys: ['gestion_procesos', 'estadisticas_formatos', 'estadistica_documental']
}), controller.resendArchivedPendingInvitations);
router.delete('/statistics/:id', auth, hasAnyRoleOrModulePermission({
  roles: [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA, ROLES.GESTION_INFORMACION, ROLES.GESTION_PROCESOS],
  moduleKeys: ['gestion_procesos', 'estadisticas_formatos', 'estadistica_documental']
}), controller.permanentlyDeleteArchivedMinute);
router.post('/statistics/:id/reactivate', auth, controller.reactivateArchivedMinute);
router.get('/mine', auth, controller.listMyMinutes);
router.get('/', auth, controller.listMinutes);
router.post('/restore-all', auth, controller.restoreAllMinutes);
router.post('/', auth, controller.saveDraft);
router.get('/:id/calendar', auth, controller.getCalendarSchedule);
router.post('/:id/calendar/connect', auth, controller.startCalendarConnection);
router.delete('/:id/calendar/connection', auth, controller.disconnectCalendar);
router.post('/:id/calendar/availability', auth, controller.calendarAvailability);
router.post('/:id/calendar/suggestions', auth, controller.calendarSuggestions);
router.put('/:id/calendar', auth, controller.saveCalendarSchedule);
router.delete('/:id/calendar', auth, controller.cancelCalendarSchedule);
router.get('/:id', auth, controller.getMinute);
router.post('/:id/restore', auth, controller.restoreMinute);
router.post('/:id/publish', auth, controller.publish);
router.post('/:id/attendance-invitations', auth, controller.sendAttendanceInvitations);
router.post('/:id/signing-access', auth, controller.getSigningAccess);
router.post('/:id/resend-invitations', auth, controller.resendInvitations);
router.post('/:id/reopen', auth, controller.reopenForEditing);
router.post('/:id/send-final', auth, controller.sendFinalMinute);
router.post('/:id/comments', auth, controller.updateComments);
router.get('/:id/word', auth, controller.downloadWord);
router.get('/:id/pdf', auth, controller.downloadPdf);
router.delete('/:id', auth, controller.deleteMinute);

module.exports = router;
