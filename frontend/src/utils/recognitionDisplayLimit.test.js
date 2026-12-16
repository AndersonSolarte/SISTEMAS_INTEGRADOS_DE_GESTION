import { claimRecognitionDisplay, RECOGNITION_WEEK_MS } from './recognitionDisplayLimit';

beforeEach(() => localStorage.clear());
const now = Date.parse('2026-12-16T12:00:00Z');
const plan = { id: 'A', status: 'monitoring', items: [{ monitoringResults: [{ created_at: new Date(now).toISOString() }] }] };

test('limits both recognition variants to three appearances per user and plan', () => {
  const options = { plan, userId: 'leader', now };
  for (let i = 0; i < 3; i++) expect(claimRecognitionDisplay(options)).toBe(now + RECOGNITION_WEEK_MS);
  expect(claimRecognitionDisplay(options)).toBe(false);
  expect(claimRecognitionDisplay({ ...options, userId: 'planning' })).toBeTruthy();
  expect(claimRecognitionDisplay({ ...options, plan: { ...plan, id: 'B' } })).toBeTruthy();
});

test('expires one week after the recorded follow-up, even on the first visit', () => {
  expect(claimRecognitionDisplay({ plan, userId: 'leader', now: now + RECOGNITION_WEEK_MS })).toBe(false);
  expect(claimRecognitionDisplay({ plan: { ...plan, status: 'closed' }, userId: 'leader', now })).toBe(false);
});

test('legacy records without dates retain the first display date and do not restart on editing', () => {
  const options = { plan: { id: 'legacy' }, userId: 'leader', now };
  expect(claimRecognitionDisplay(options)).toBeTruthy();
  expect(claimRecognitionDisplay({ ...options, now: now + RECOGNITION_WEEK_MS })).toBe(false);
});
