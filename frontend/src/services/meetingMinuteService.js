import api from './api';

const root = '/meeting-minutes';
const unwrap = (response) => response.data;

const meetingMinuteService = {
  listActionPlanDrafts: () => api.get(`${root}/action-plan-drafts`).then(unwrap),
  getActionPlanDraft: (id) => api.get(`${root}/action-plan-drafts/${id}`).then(unwrap),
  updateActionPlanDraft: (id, payload) => api.patch(`${root}/action-plan-drafts/${id}`, payload).then(unwrap),
  getConfig: () => api.get(`${root}/config`).then(unwrap),
  updateConfig: (enabled, formatCode) => api.patch(`${root}/config`, formatCode ? { enabled, format_code: formatCode } : { enabled }).then(unwrap),
  lookupParticipant: (document) => api.get(`${root}/participants/lookup`, { params: { document } }).then(unwrap),
  searchParticipants: (query) => api.get(`${root}/participants/search`, { params: { query } }).then(unwrap),
  lookupEnrolledStudent: (document) => api.get(`${root}/students/lookup`, { params: { document } }).then(unwrap),
  listLocations: () => api.get(`${root}/locations`).then(unwrap),
  list: () => api.get(root).then(unwrap),
  listMine: () => api.get(`${root}/mine`).then(unwrap),
  getNextCouncilNumber: (year) => api.get(`${root}/next-number`, { params: { year } }).then(unwrap),
  reactivateArchivedMinute: (id) => api.post(`${root}/statistics/${id}/reactivate`).then(unwrap),
  getStatistics: (year = '') => api.get(`${root}/statistics`, { params: year ? { year } : {} }).then(unwrap),
  downloadArchivedPdf: (id) => api.get(`${root}/statistics/${id}/pdf`, { responseType: 'blob' }).then((response) => response.data),
  resendArchivedPendingInvitations: (id, payload = {}) => api.post(`${root}/statistics/${id}/resend-pending`, payload).then(unwrap),
  deleteArchivedMinutePermanently: (id) => api.delete(`${root}/statistics/${id}`).then(unwrap),
  get: (id) => api.get(`${root}/${id}`).then(unwrap),
  save: (payload) => api.post(root, payload).then(unwrap),
  publish: (id, payload = {}) => api.post(`${root}/${id}/publish`, payload).then(unwrap),
  sendAttendanceInvitations: (id, payload = {}) => api.post(`${root}/${id}/attendance-invitations`, payload).then(unwrap),
  getSigningAccess: (id, payload = {}) => api.post(`${root}/${id}/signing-access`, payload).then(unwrap),
  resendInvitations: (id, payload = {}) => api.post(`${root}/${id}/resend-invitations`, payload).then(unwrap),
  reopen: (id) => api.post(`${root}/${id}/reopen`).then(unwrap),
  sendFinal: (id) => api.post(`${root}/${id}/send-final`).then(unwrap),
  updateComments: (id, payload) => api.post(`${root}/${id}/comments`, payload).then(unwrap),
  getCalendarSchedule: (id) => api.get(`${root}/${id}/calendar`).then(unwrap),
  listUpcomingCalendar: () => api.get(`${root}/calendar/upcoming`).then(unwrap),
  startCalendarConnection: (id) => api.post(`${root}/${id}/calendar/connect`).then(unwrap),
  disconnectCalendar: (id) => api.delete(`${root}/${id}/calendar/connection`).then(unwrap),
  checkCalendarAvailability: (id, payload) => api.post(`${root}/${id}/calendar/availability`, payload).then(unwrap),
  suggestCalendarSlots: (id, payload) => api.post(`${root}/${id}/calendar/suggestions`, payload).then(unwrap),
  saveCalendarSchedule: (id, payload) => api.put(`${root}/${id}/calendar`, payload).then(unwrap),
  cancelCalendarSchedule: (id) => api.delete(`${root}/${id}/calendar`).then(unwrap),
  downloadWord: (id, params = {}) => api.get(`${root}/${id}/word`, { params, responseType: 'blob' }).then((response) => response.data),
  downloadPdf: (id, params = {}) => api.get(`${root}/${id}/pdf`, { params, responseType: 'blob' }).then((response) => response.data),
  deleteMinute: (id) => api.delete(`${root}/${id}`).then(unwrap),
  restoreMinute: (id) => api.post(`${root}/${id}/restore`).then(unwrap),
  restoreAll: () => api.post(`${root}/restore-all`).then(unwrap),
  publicMinute: (token) => api.get(`${root}/public/${encodeURIComponent(String(token || '').trim())}`, { skipAuthRedirect: true }).then(unwrap),
  attendanceInvitation: (token) => api.get(`${root}/attendance/${encodeURIComponent(String(token || '').trim())}`, { skipAuthRedirect: true }).then(unwrap),
  confirmAttendance: (token) => api.post(`${root}/attendance/${encodeURIComponent(String(token || '').trim())}/present`, {}, { skipAuthRedirect: true }).then(unwrap),
  googleSigningAccess: (token, payload) => api.post(`${root}/public/${encodeURIComponent(String(token || '').trim())}/google-access`, payload, { skipAuthRedirect: true }).then(unwrap),
  sign: (token, payload) => api.post(`${root}/public/${encodeURIComponent(String(token || '').trim())}/sign`, payload, { skipAuthRedirect: true }).then(unwrap)
};

export default meetingMinuteService;
