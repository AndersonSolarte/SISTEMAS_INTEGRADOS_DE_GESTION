import api from './api';

const root = '/strategic-planning';
const data = (response) => response.data;
const PED_STATS_UPDATED_EVENT = 'siac:ped-statistics-updated';
const PED_STATS_STORAGE_KEY = 'siac:ped-statistics-updated-at';

export const notifyPedStatisticsUpdated = () => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PED_STATS_STORAGE_KEY, String(Date.now()));
  } catch (_) {}
  window.dispatchEvent(new Event(PED_STATS_UPDATED_EVENT));
};

const withStatsSync = (promise) => promise.then((result) => {
  notifyPedStatisticsUpdated();
  return result;
});

const strategicPlanningService = {
  bootstrap: () => api.get(`${root}/bootstrap`).then(data),
  annualProjections: strategicPlanId => api.get(`${root}/annual-projections`, { params: { strategicPlanId } }).then(data),
  reviewAnnualProjection: (id, decision) => api.post(`${root}/annual-projections/${id}/review`, { decision }).then(data),
  listPlans: () => api.get(`${root}/plans`).then(data),
  createPlan: (payload) => withStatsSync(api.post(`${root}/plans`, payload).then(data)),
  updatePlan: (id, payload) => withStatsSync(api.patch(`${root}/plans/${id}`, payload).then(data)),
  deletePlan: (id) => withStatsSync(api.delete(`${root}/plans/${id}`).then(data)),
  createLevel: (planId, payload) => withStatsSync(api.post(`${root}/plans/${planId}/levels`, payload).then(data)),
  updateLevel: (planId, levelId, payload) => withStatsSync(api.patch(`${root}/plans/${planId}/levels/${levelId}`, payload).then(data)),
  deleteLevel: (planId, levelId) => withStatsSync(api.delete(`${root}/plans/${planId}/levels/${levelId}`).then(data)),
  listStructure: (planId) => api.get(`${root}/plans/${planId}/structure`).then(data),
  createElement: (planId, payload) => withStatsSync(api.post(`${root}/plans/${planId}/elements`, payload).then(data)),
  updateElement: (planId, elementId, payload) => withStatsSync(api.patch(`${root}/plans/${planId}/elements/${elementId}`, payload).then(data)),
  deleteElement: (planId, elementId) => withStatsSync(api.delete(`${root}/plans/${planId}/elements/${elementId}`).then(data)),
  applyInstitutionalTemplate: (planId) => withStatsSync(api.post(`${root}/plans/${planId}/apply-institutional-template`).then(data)),
  createPolicyFields: (planId, payload) => withStatsSync(api.post(`${root}/plans/${planId}/fields/presets/institutional-policies`, payload).then(data)),
  createField: (planId, payload) => withStatsSync(api.post(`${root}/plans/${planId}/fields`, payload).then(data)),
  reorderFields: (planId, fieldIds) => withStatsSync(api.put(`${root}/plans/${planId}/fields/reorder`, { fieldIds }).then(data)),
  updateField: (planId, fieldId, payload) => withStatsSync(api.patch(`${root}/plans/${planId}/fields/${fieldId}`, payload).then(data)),
  deleteField: (planId, fieldId) => withStatsSync(api.delete(`${root}/plans/${planId}/fields/${fieldId}`).then(data)),
  previewFieldSchema: (planId, formData) => api.post(`${root}/plans/${planId}/field-schema/preview`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  confirmFieldSchema: (importId, payload) => withStatsSync(api.post(`${root}/field-schema-imports/${importId}/confirm`, payload).then(data)),
  upsertCatalog: (planId, payload) => withStatsSync(api.post(`${root}/plans/${planId}/catalog-items`, payload).then(data)),
  updateCatalog: (planId, itemId, payload) => withStatsSync(api.patch(`${root}/plans/${planId}/catalog-items/${itemId}`, payload).then(data)),
  deleteCatalog: (planId, itemId) => withStatsSync(api.delete(`${root}/plans/${planId}/catalog-items/${itemId}`).then(data)),
  downloadReferenceTemplate: (planId) => api.get(`${root}/plans/${planId}/reference-template`, { responseType: 'blob', timeout: 60000 }).then((response) => response.data),
  previewReferences: (planId, formData) => api.post(`${root}/plans/${planId}/reference-imports/preview`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  confirmReferences: (importId) => withStatsSync(api.post(`${root}/reference-imports/${importId}/confirm`).then(data)),
  leaderOptions: (planId) => api.get(`${root}/plans/${planId}/leader-options`).then(data),
  lookupMeetingParticipant: (planId, document) => api.get(`${root}/plans/${planId}/participant-lookup`, { params: { document } }).then(data),
  searchMeetingParticipants: (planId, query) => api.get(`${root}/plans/${planId}/participant-search`, { params: { q: query } }).then(data),
  termDependencies: (planId, termId) => api.get(`${root}/plans/${planId}/term-dependencies`, { params: termId ? { termId } : {} }).then(data),
  downloadTermDependencyTemplate: (termId) => api.get(`${root}/terms/${termId}/dependencies-template`, { responseType: 'blob', timeout: 60000 }).then((response) => response.data),
  previewTermDependencies: (termId, formData) => api.post(`${root}/terms/${termId}/dependencies-import/preview`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  confirmTermDependencies: (importId) => withStatsSync(api.post(`${root}/term-dependency-imports/${importId}/confirm`).then(data)),
  addTermDependency: (termId, payload) => withStatsSync(api.post(`${root}/terms/${termId}/dependencies`, payload).then(data)),
  removeTermDependency: (termId, assignmentId) => withStatsSync(api.delete(`${root}/terms/${termId}/dependencies/${assignmentId}`).then(data)),
  createTerm: (planId, payload) => withStatsSync(api.post(`${root}/plans/${planId}/terms`, payload).then(data)),
  updateTerm: (termId, payload) => withStatsSync(api.patch(`${root}/terms/${termId}`, payload).then(data)),
  deleteTerm: (termId) => withStatsSync(api.delete(`${root}/terms/${termId}`).then(data)),
  listActionPlans: (params = {}) => api.get(`${root}/action-plans`, { params }).then(data),
  getMyActionPlans: () => api.get(`${root}/my-action-plans`).then(data),
  getActionPlan: (id) => api.get(`${root}/action-plans/${id}`, { timeout: 30000 }).then(data),
  getPlanNotebook: (id) => api.get(`${root}/action-plans/${id}/notebook`).then(response => response.data.data),
  savePlanNotebook: (id, payload) => api.put(`${root}/action-plans/${id}/notebook`, payload).then(response => response.data.data),
  exportActionPlan: (id) => api.get(`${root}/action-plans/${id}/export`, { responseType: 'blob', timeout: 60000 }).then((response) => {
    const disposition = response.headers?.['content-disposition'] || '';
    const name = /filename="([^"]+)"/.exec(disposition)?.[1];
    if (name) response.data.downloadName = name;
    return response.data;
  }),
  syncDriveExcel: (id) => withStatsSync(api.post(`${root}/action-plans/${id}/sync-drive-excel`).then(data)),
  createActionPlan: (payload) => withStatsSync(api.post(`${root}/action-plans`, payload).then(data)),
  updateActionPlan: (id, payload) => withStatsSync(api.patch(`${root}/action-plans/${id}`, payload).then(data)),
  updateStage1Timeline: (id, payload) => api.put(`${root}/action-plans/${id}/stage1-timeline`, payload).then(data),
  deleteActionPlan: (id) => withStatsSync(api.delete(`${root}/action-plans/${id}`).then(data)),
  bulkDeleteActionPlans: (termId) => withStatsSync(api.post(`${root}/terms/${termId}/action-plans/bulk-delete`).then(data)),
  bulkCreateActionPlans: (termId) => withStatsSync(api.post(`${root}/terms/${termId}/action-plans/bulk-create`).then(data)),
  addItem: (id, payload) => withStatsSync(api.post(`${root}/action-plans/${id}/items`, payload, { timeout: 30000 }).then(data)),
  searchActivitySuggestions: (planId, query = '') => api.get(`${root}/action-plans/${planId}/activity-suggestions`, { params: { q: query }, timeout: 15000 }).then(data),
  downloadDynamicItemTemplate: (id) => api.get(`${root}/action-plans/${id}/items-template`, { responseType: 'blob', timeout: 60000 }).then((response) => response.data),
  previewDynamicItems: (id, formData) => api.post(`${root}/action-plans/${id}/items-import/preview`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  confirmDynamicItems: (importId) => withStatsSync(api.post(`${root}/action-items-imports/${importId}/confirm`).then(data)),
  updateItem: (id, itemId, payload) => withStatsSync(api.patch(`${root}/action-plans/${id}/items/${itemId}`, payload, { timeout: 30000 }).then(data)),
  listItemChanges: (id) => api.get(`${root}/action-plans/${id}/activity-changes`).then(data),
  approveItemChange: (id, itemId, requestId, revision) => withStatsSync(api.post(`${root}/action-plans/${id}/items/${itemId}/changes/${requestId}/approve`, { expected_revision: revision }).then(data)),
  deleteItem: (id, itemId, payload = {}) => withStatsSync(api.delete(`${root}/action-plans/${id}/items/${itemId}`, { data: payload }).then(data)),
  replicateItem: (id, itemId, payload) => withStatsSync(api.post(`${root}/action-plans/${id}/items/${itemId}/replicate`, payload, { timeout: 45000 }).then(data)),
  reviewExecutionItem: (planId, itemId, payload) => api.post(`${root}/action-plans/${planId}/items/${itemId}/leader-feedback`, payload).then(data),
  sendChatMessage: (id, payload) => api.post(`${root}/action-plans/${id}/chat-messages`, payload).then(data),
  clearChatThread: (id, payload = {}) => api.post(`${root}/action-plans/${id}/chat-clear`, payload).then(data),
  transition: (id, payload) => withStatsSync(api.post(`${root}/action-plans/${id}/transitions`, payload).then(data)),
  transferLeader: (id, payload) => withStatsSync(api.post(`${root}/action-plans/${id}/transfer-leader`, payload).then(data)),
  saveMonitoring: (itemId, periodId, payload) => withStatsSync(api.put(`${root}/action-items/${itemId}/monitoring/${periodId}`, payload).then(data)),
  createMeeting: (id, payload) => api.post(`${root}/action-plans/${id}/meetings`, payload).then(data),
  updateMeeting: (meetingId, payload) => api.put(`${root}/meetings/${meetingId}`, payload).then(data),
  improveMinuteText: (id, payload) => api.post(`${root}/action-plans/${id}/improve-minute-text`, payload, { timeout: 45000 }).then(data),
  generateMinuteSummary: (id, payload) => api.post(`${root}/action-plans/${id}/generate-minute-summary`, payload, { timeout: 60000 }).then(data),
  createMinute: (meetingId, payload = {}) => api.post(`${root}/meetings/${meetingId}/minutes`, payload).then(data),
  publishMinute: (minuteId, payload = {}) => api.post(`${root}/minutes/${minuteId}/publish`, payload).then(data),
  finalizeMinute: (minuteId, payload = {}) => api.post(`${root}/minutes/${minuteId}/finalize`, payload).then(data),
  accountMinuteSigning: (minuteId) => api.post(`${root}/minutes/${minuteId}/account-signing`).then(response => response.data.data),
  downloadMinutePdf: (minuteId, type = 'original') => api.get(`${root}/minutes/${minuteId}/pdf`, { params: { type }, responseType: 'blob', timeout: 60000 }).then((response) => response.data),
  downloadMinuteWord: (minuteId) => api.get(`${root}/minutes/${minuteId}/word`, { responseType: 'blob', timeout: 60000 }).then((response) => response.data),
  downloadEvidence: (evidenceId, preview = false) => api.get(`${root}/evidence/${evidenceId}/download`, { params: preview ? { preview: true } : {}, responseType: 'blob', timeout: 60000 }).then((response) => response.data),
  uploadEvidence: (itemId, formData) => api.post(`${root}/action-items/${itemId}/evidence`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  getActionItemDriveFolder: (itemId, periodId = null) => api.get(`${root}/action-items/${itemId}/drive-folder`, { params: periodId ? { periodId } : {} }).then(data),
  getActionPlanMinutesDriveFolder: (id) => api.get(`${root}/action-plans/${id}/minutes-folder`).then(data),
  reconcile: (termId) => withStatsSync(api.post(`${root}/terms/${termId}/reconcile`).then(data)),
  syncActionRepository: (termId) => api.post(`${root}/terms/${termId}/action-repository/sync`, {}, { timeout: 300000 }).then(data),
  closeTerm: (termId) => withStatsSync(api.post(`${root}/terms/${termId}/close`).then(data)),
  syncJobs: () => api.get(`${root}/sync-jobs`).then(data),
  analytics: (params = {}) => api.get(`${root}/analytics`, { params }).then(data),
  audit: () => api.get(`${root}/audit`).then(data),
  previewBudget: (formData) => api.post(`${root}/budget-imports/preview`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  confirmBudget: (id) => withStatsSync(api.post(`${root}/budget-imports/${id}/confirm`).then(data)),
  previewHistorical: (formData) => api.post(`${root}/historical-imports/preview`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then(data),
  publicMinute: (token) => api.get(`/public/strategic-planning/minutes/${token}`, { skipAuthRedirect: true }).then(data),
  requestCode: (token, payload) => api.post(`/public/strategic-planning/minutes/${token}/request-code`, payload, { skipAuthRedirect: true }).then(data),
  signExternal: (token, payload) => api.post(`/public/strategic-planning/minutes/${token}/sign`, payload, { skipAuthRedirect: true }).then(data),
  getCalendarSchedule: (planId) => api.get(`${root}/action-plans/${planId}/calendar`).then(data),
  listUpcomingCalendar: (planId) => api.get(`${root}/action-plans/${planId}/calendar/upcoming`).then(data),
  startCalendarConnection: (planId) => api.post(`${root}/action-plans/${planId}/calendar/connect`).then(data),
  disconnectCalendar: (planId) => api.delete(`${root}/action-plans/${planId}/calendar/connection`).then(data),
  checkCalendarAvailability: (planId, payload) => api.post(`${root}/action-plans/${planId}/calendar/availability`, payload).then(data),
  suggestCalendarSlots: (planId, payload) => api.post(`${root}/action-plans/${planId}/calendar/suggestions`, payload).then(data),
  saveCalendarSchedule: (planId, payload) => api.put(`${root}/action-plans/${planId}/calendar`, payload).then(data),
  cancelCalendarSchedule: (planId, params = {}) => api.delete(`${root}/action-plans/${planId}/calendar`, { params }).then(data),
  getLiveStatistics: (params = {}) => api.get(`${root}/statistics`, { params }).then(data),
  getNotifications: () => api.get(`${root}/notifications`).then(data),
  markNotificationRead: (id) => api.post(`${root}/notifications/${id}/read`).then(data),
  markAllNotificationsRead: () => api.post(`${root}/notifications/read-all`).then(data)
};

export default strategicPlanningService;
