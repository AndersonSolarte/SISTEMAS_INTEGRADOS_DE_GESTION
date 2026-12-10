const fields = ['code', 'strategic_element_id', 'activity', 'indicator_type', 'indicator', 'target', 'starts_on', 'ends_on', 'responsible_catalog_item_id', 'co_responsibles'];
const labels = { code: 'Código', strategic_element_id: 'Relación estratégica', activity: 'Actividad', indicator_type: 'Tipo de indicador', indicator: 'Indicador', target: 'Meta', starts_on: 'Fecha inicio', ends_on: 'Fecha fin', responsible_catalog_item_id: 'Responsable', co_responsibles: 'Corresponsables' };
const fail = (message, statusCode = 409) => Object.assign(new Error(message), { statusCode });
const protectedKey = key => /^(legacy_|official_observations$|policy_statistics$|indicators_progress$|indicator_codes$|previous_activity_codes$|leader_review_|added_in_execution_at$|progress_s[12]$|observations_s[12]$|total_progress$|pm_|monitoring_|execution_|evidence|application_created$)/i.test(key) || ['__proto__', 'constructor', 'prototype'].includes(key);
const stable = value => JSON.stringify(value == null ? null : Array.isArray(value) ? value.map(v => JSON.parse(stable(v))) : typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, JSON.parse(stable(value[key]))])) : value);
const same = (a, b) => stable(a) === stable(b);

function snapshot(item) {
  return { ...Object.fromEntries(fields.map(key => [key, item[key] ?? (key === 'co_responsibles' ? [] : null)])),
    custom_values: Object.fromEntries(Object.entries(item.custom_values || {}).filter(([key]) => !protectedKey(key))) };
}

function differences(before, after, schemaFields = []) {
  const changes = fields.filter(key => !same(before[key], after[key])).map(key => ({ key, label: labels[key], before: before[key] ?? null, after: after[key] ?? null }));
  const customLabels = { activity: 'Actividad', strategic_objective: 'Objetivo estratégico', strategic_guideline: 'Lineamiento estratégico', macroactivity: 'Macroactividad', responsible: 'Responsable de ejecución', co_responsible: 'Corresponsables',
    ...Object.fromEntries(['Resultado', 'Logro', 'Impacto'].flatMap(kind => [[`indicador${kind}`, `Indicador de ${kind === 'Resultado' ? 'gestión' : kind.toLowerCase()}`], [`meta${kind}`, `Meta de ${kind === 'Resultado' ? 'gestión' : kind.toLowerCase()}`], [`indicador${kind}Activo`, `Indicador de ${kind === 'Resultado' ? 'gestión' : kind.toLowerCase()} habilitado`]])),
    ...Object.fromEntries(schemaFields.map(field => [field.key, field.label])) };
  for (const key of new Set([...Object.keys(before.custom_values || {}), ...Object.keys(after.custom_values || {})])) {
    if (!protectedKey(key) && !same(before.custom_values?.[key], after.custom_values?.[key])) {
      changes.push({ key: 'custom_values.' + key, label: customLabels[key] || key, before: before.custom_values?.[key] ?? null, after: after.custom_values?.[key] ?? null });
    }
  }
  return changes;
}

function reportableChanges(changes = []) {
  const mirrors = { activity: 'activity', actividad: 'activity', actividades: 'activity', indicator: 'indicator', indicador: 'indicator', target: 'target', meta: 'target', indicator_type: 'indicator_type', starts_on: 'starts_on', ends_on: 'ends_on', co_responsibles: 'co_responsibles',
    indicadorResultado: 'indicator', indicadorLogro: 'indicator', indicadorImpacto: 'indicator', metaResultado: 'target', metaLogro: 'target', metaImpacto: 'target' };
  return changes.filter(change => {
    if (!change.key.startsWith('custom_values.')) return true;
    const root = mirrors[change.key.slice(14)];
    return !root || !changes.some(other => other.key === root && same(other.before, change.before) && same(other.after, change.after));
  });
}

function assertReviewer(actor) {
  if (actor?.role !== 'planeacion_efectividad') throw fail('Solo Planeación y Efectividad puede aprobar cambios de actividades.', 403);
}
function assertEditor(actor) {
  if (!['administrador', 'planeacion_efectividad'].includes(actor?.role)) throw fail('No tiene acceso a las propuestas de modificación.', 403);
}
function assertRevision(request, expected) {
  if (request.status !== 'pending') throw fail('Esta propuesta ya fue finalizada.');
  if (!Number.isInteger(expected) || request.revision !== expected) throw fail('La propuesta cambió mientras la revisaba. Actualice y revise la nueva versión.');
}

function approvalPayload(request, item) {
  if (Number(item.version) !== Number(request.base_version)) throw fail('La actividad oficial cambió después de iniciar esta propuesta. No se sobrescribirá; revise y genere una propuesta sobre la versión vigente.');
  const current = snapshot(item);
  const result = { ...current, custom_values: { ...(item.custom_values || {}) } };
  for (const change of differences(request.base_snapshot, request.proposed_snapshot)) {
    const custom = change.key.startsWith('custom_values.');
    const key = custom ? change.key.slice(14) : change.key;
    const currentValue = custom ? current.custom_values?.[key] : current[key];
    if (!same(currentValue, change.before)) throw fail('El campo «' + change.label + '» cambió en la actividad oficial. Revise antes de aprobar.');
    if (custom) result.custom_values[key] = change.after;
    else result[key] = change.after;
  }
  return result;
}

module.exports = { snapshot, differences, reportableChanges, assertReviewer, assertEditor, assertRevision, approvalPayload, fail };
