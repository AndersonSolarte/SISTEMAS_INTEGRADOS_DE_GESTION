import { activityChangeEditPayload } from './activityChangeEditPayload';
const initial = { activity: 'Actividad', starts_on: '', indicator: 'Indicador', indicator_type: 'Resultado', target: '10', custom_values: { activity: 'Actividad', responsible: 'Líder', indicadorResultado: 'Indicador', metaResultado: '10' } };
const serialized = { code: '2026-R74-001', activity: 'Actividad ', starts_on: '2026-01-01', indicator: 'Indicador', target: '10', indicator_type: 'Resultado',
  expected_proposal_revision: 2, expected_item_version: 1, custom_values: { ...initial.custom_values, activity: 'Actividad ', starts_on: '2026-01-01', indicator: 'Indicador', target: '10' } };

test('a trailing space is retained while untouched defaults are omitted', () => {
  const current = { ...initial, activity: 'Actividad ', custom_values: { ...initial.custom_values, activity: 'Actividad ' } };
  const result = activityChangeEditPayload(serialized, initial, current);
  expect(result.activity).toBe('Actividad ');
  expect(result.custom_values).toEqual({ activity: 'Actividad ' });
  expect(result.starts_on).toBeUndefined();
  expect(result.target).toBeUndefined();
  expect(result.expected_proposal_revision).toBe(2);
});
test('punctuation and repeated spaces in dynamic text fields are reported', () => {
  const current = { ...initial, custom_values: { ...initial.custom_values, description: 'Texto,  con espacio ' } };
  const result = activityChangeEditPayload({ ...serialized, custom_values: { ...serialized.custom_values, description: current.custom_values.description } }, initial, current);
  expect(result.custom_values).toEqual({ description: 'Texto,  con espacio ' });
  expect(result.activity).toBeUndefined();
});
test('unchanged forms do not submit generated fields as user modifications', () => {
  const result = activityChangeEditPayload(serialized, initial, initial);
  expect(result.activity).toBeUndefined();
  expect(result.custom_values).toBeUndefined();
  expect(result.indicator).toBeUndefined();
});
test('changing an indicator keeps its corresponding primary values synchronized', () => {
  const current = { ...initial, custom_values: { ...initial.custom_values, indicadorResultado: 'Indicador, ' } };
  const result = activityChangeEditPayload({ ...serialized, indicator: 'Indicador, ', custom_values: { ...serialized.custom_values, indicadorResultado: 'Indicador, ', indicator: 'Indicador, ' } }, initial, current);
  expect(result.indicator).toBe('Indicador, ');
  expect(result.custom_values.indicadorResultado).toBe('Indicador, ');
  expect(result.custom_values.responsible).toBeUndefined();
  expect(result.target).toBeUndefined();
  expect(result.indicator_type).toBeUndefined();
});
