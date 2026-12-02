import { actionPlanStatusOptions, filterActionPlanStatus } from './actionPlanStatusFilter';
import { filterActionPlanUnits } from './actionPlanSearch';
const units = [{ id: 'a', name: 'Ingeniería de Sistemas' }, { id: 'b', name: 'Biblioteca' }, { id: 'c', name: 'Deporte' }];
const plans = [{ id: 'first', catalog_item_id: 'a', status: 'monitoring', pending_activity_changes: 2 }, { id: 'second', catalog_item_id: 'b', status: 'active', pending_activity_changes: 0 }];

test('feedback is independent of workflow status and never duplicates a dependency', () => {
  expect(filterActionPlanStatus(units, plans, 'pending_feedback').map(unit => unit.id)).toEqual(['a']);
  expect(filterActionPlanStatus(units, plans, 'monitoring').map(unit => unit.id)).toEqual(['a']);
  expect(filterActionPlanStatus(units, plans, 'active').map(unit => unit.id)).toEqual(['b']);
  expect(filterActionPlanStatus(units, plans, 'uncreated').map(unit => unit.id)).toEqual(['c']);
});

test('search and status intersect and approved feedback leaves the filtered list', () => {
  expect(filterActionPlanUnits(filterActionPlanStatus(units, plans, 'pending_feedback'), plans, 'SISTEMAS')).toEqual([units[0]]);
  expect(filterActionPlanUnits(filterActionPlanStatus(units, plans, 'active'), plans, 'sistemas')).toEqual([]);
  expect(filterActionPlanStatus(units, [{ ...plans[0], pending_activity_changes: 0 }], 'pending_feedback')).toEqual([]);
});

test('options include known and new workflow statuses with counts for the current plans only', () => {
  const options = actionPlanStatusOptions(units, plans, { active: { label: 'En ejecución' }, closed: { label: 'Cerrado' } });
  expect(options.find(option => option.value === 'all').count).toBe(3);
  expect(options.find(option => option.value === 'pending_feedback').count).toBe(1);
  expect(options.find(option => option.value === 'closed')).toBeUndefined();
  expect(options.find(option => option.value === 'monitoring').count).toBe(1);
});

test('states without current results disappear, including feedback after its approval', () => {
  const options = actionPlanStatusOptions([units[1]], [plans[1]], { active: { label: 'En ejecución' }, formulation: { label: 'En formulación' } });
  expect(options.map(option => option.value)).toEqual(['all', 'active']);
});
