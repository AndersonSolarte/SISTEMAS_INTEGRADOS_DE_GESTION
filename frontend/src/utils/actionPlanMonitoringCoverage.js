import { getActiveIndicators } from './actionPlanIndicators';

const registered = value => value !== null && value !== undefined && String(value).trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;

export function actionPlanMonitoringCoverage(items = [], periods = [], applies = () => true) {
  let expected = 0;
  let recorded = 0;
  let completedActivities = 0;
  let secondPeriodRecorded = 0;
  const pending = [];
  items.filter(item => !item.deleted_at).forEach(item => {
    const indicators = getActiveIndicators(item);
    const applicable = periods.filter(period => applies(item, period, periods));
    let activityExpected = 0;
    let activityRecorded = 0;
    applicable.forEach(period => indicators.forEach(indicator => {
      activityExpected++;
      const entries = item.custom_values?.monitoring_indicators?.[period.id] || {};
      const normalize = kind => /^(gesti[oó]n|resultado)$/i.test(kind) ? 'resultado' : String(kind).toLowerCase();
      const entry = Object.entries(entries).find(([key]) => normalize(key) === normalize(indicator.kind))?.[1];
      const value = entry && typeof entry === 'object' ? entry.progress : entry;
      const general = (item.monitoringResults || []).find(r => String(r.monitoring_period_id) === String(period.id));
      // Legacy plans store one valuation for the activity; the table uses it
      // for indicator lanes without their own record. Explicit blanks remain pending.
      if (registered(value) || (entry === undefined && registered(general?.physical_progress))) {
        activityRecorded++;
        if (['S2', 'IIP'].includes(String(period.code || '').trim().toUpperCase()) || Number(period.position) === 2) secondPeriodRecorded++;
      }
      else pending.push(`${item.code || 'Actividad'} · ${indicator.shortLabel} · ${period.code || period.name || `S${period.position || ''}`}`);
    }));
    expected += activityExpected;
    recorded += activityRecorded;
    if (activityExpected > 0 && activityExpected === activityRecorded) completedActivities++;
  });
  return { expected, recorded, completedActivities, secondPeriodRecorded, pending, percent: expected ? Math.floor(recorded * 100 / expected) : 0, complete: expected > 0 && recorded === expected };
}
