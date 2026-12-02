const byUnit = plans => {
  const result = new Map();
  plans.forEach(plan => {
    const id = String(plan.catalog_item_id || plan.organizationalUnit?.id);
    if (!result.has(id)) result.set(id, plan);
  });
  return result;
};

export function filterActionPlanStatus(units, plans, status = 'all') {
  if (status === 'all') return units;
  const indexed = byUnit(plans);
  return units.filter(unit => {
    const plan = indexed.get(String(unit.id));
    if (status === 'pending_feedback') return Number(plan?.pending_activity_changes) > 0;
    if (status === 'uncreated') return !plan;
    return plan?.status === status;
  });
}

export function actionPlanStatusOptions(units, plans, labels) {
  const statuses = [...new Set([...Object.keys(labels), ...plans.map(plan => plan.status).filter(Boolean)])];
  return [{ value: 'all', label: 'Todos los estados', count: units.length },
    { value: 'pending_feedback', label: 'Retroalimentación pendiente', count: filterActionPlanStatus(units, plans, 'pending_feedback').length },
    ...statuses.map(status => ({ value: status, label: labels[status]?.label || status, count: filterActionPlanStatus(units, plans, status).length })),
    { value: 'uncreated', label: 'Sin plan creado', count: filterActionPlanStatus(units, plans, 'uncreated').length }]
    .filter(option => option.value === 'all' || option.count > 0);
}
