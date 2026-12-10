import { ACTION_PLAN_MINUTE_KINDS, actionPlanMinuteKind, actionPlanMinuteConfig } from './actionPlanMinuteKind';

test('offers exactly three action plan minute types with the corresponding generation source', () => {
  expect(ACTION_PLAN_MINUTE_KINDS).toHaveLength(3);
  expect(actionPlanMinuteConfig('formulation').generateLabel).toBe('Generar desde actividades');
  expect(actionPlanMinuteConfig('monitoring_s1').generateLabel).toContain('primer seguimiento');
  expect(actionPlanMinuteConfig('monitoring_s2').generateLabel).toContain('segundo seguimiento');
});
test('reopening persisted minutes preserves their type; existing concertation minutes remain unchanged', () => {
  for (const kind of ACTION_PLAN_MINUTE_KINDS) expect(actionPlanMinuteKind({ type: kind.value })).toBe(kind.value);
  expect(actionPlanMinuteKind({})).toBe('formulation');
});
test('recognizes already scheduled monitoring minutes only when linked to the appropriate cut', () => {
  const periods = [{ id: 's2', code: 'S2', position: 2 }];
  expect(actionPlanMinuteKind({ type: 'monitoring', monitoring_period_id: 's2' }, periods)).toBe('monitoring_s2');
  expect(actionPlanMinuteKind({ type: 'monitoring', monitoring_period_id: 'other' }, periods)).toBe('formulation');
});
