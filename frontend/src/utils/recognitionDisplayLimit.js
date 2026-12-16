export const RECOGNITION_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function claimRecognitionDisplay({ plan, userId, now = Date.now(), storage = window.localStorage }) {
  if (!plan?.id || !userId || plan.status === 'closed') return false;
  const key = `siac:plan-recognition:v1:${userId}:${plan.id}`;
  try {
    const saved = JSON.parse(storage.getItem(key) || 'null');
    // Creation dates anchor the window to the recorded follow-up, rather than
    // extending it each time a valuation or the plan is edited.
    const dates = (plan.items || []).filter(item => !item.deleted_at)
      .flatMap(item => item.monitoringResults || [])
      .filter(result => !result.deleted_at)
      .map(result => Date.parse(result.created_at || result.createdAt))
      .filter(Number.isFinite);
    const recordedAt = dates.length ? Math.max(...dates) : now;
    const firstShownAt = Math.min(saved?.firstShownAt || now, recordedAt);
    const count = Number(saved?.count) || 0;
    if (count >= 3 || now >= firstShownAt + RECOGNITION_WEEK_MS || now < firstShownAt) return false;
    storage.setItem(key, JSON.stringify({ firstShownAt, count: count + 1 }));
    return firstShownAt + RECOGNITION_WEEK_MS;
  } catch (_) {
    // If the browser cannot retain the limit, avoid repeatedly interrupting.
    return false;
  }
}
