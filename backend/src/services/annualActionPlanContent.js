const { createHash } = require('crypto');
const { description } = require('./actionItemCodingService');

const FIELDS = ['strategic_element_id', 'activity', 'indicator_type', 'indicator', 'target',
  'starts_on', 'ends_on', 'responsible_catalog_item_id', 'co_responsibles'];
const INTERNAL = /^(?:legacy_|monitoring_|official_observations$|pm_|source_|drive_|sync_|previous_activity_codes$|indicator_codes$|application_created$|carry_forward|total_progress$|current_progress$|progress_|observations?|notes?|minutes?|traffic_light|achieved_value|avance|cumplimiento|evidencia|firma|acta|observacion|nota)/i;
const INDICATORS = new Set(['indicator', 'indicador', 'indicadorResultado', 'indicadorLogro', 'indicadorImpacto']);
const EXECUTION = /(?:progress|avance|monitoring|seguimiento|evidence|evidencia|signature|firma|observaci[oó]n|cumplimiento)/i;

const shiftDate = (value, year) => {
  const match = String(value || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
  if (!match) return value;
  const month = Number(match[1]);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${match[1]}-${String(Math.min(Number(match[2]), last)).padStart(2, '0')}`;
};

// Only formulation values are copied. The annual schema supplies any additional
// institution-configured columns; execution and provenance are never inherited.
function planningContent(item, schema = {}, targetYear = null, sourceYear = targetYear ? targetYear - 1 : null) {
  const projectDate = value => shiftDate(value, Number(String(value || '').slice(0, 4)) + Number(targetYear) - Number(sourceYear));
  const allowed = new Set((schema.fields || []).filter(field => !EXECUTION.test(`${field.key} ${field.label} ${field.data_type}`)).map(field => field.key));
  const standard = ['activity', 'actividad', 'indicator', 'indicador', 'target', 'meta', 'indicator_type',
    'strategic_objective', 'strategic_guideline', 'macroactivity', 'responsible', 'co_responsible',
    'institutional_policy', 'institutional_policy_lines', 'politicas', 'lineasAccionPolitica', 'policy_statistics',
    'indicadorResultado', 'indicadorLogro', 'indicadorImpacto', 'metaResultado', 'metaLogro', 'metaImpacto',
    'indicadorResultadoActivo', 'indicadorLogroActivo', 'indicadorImpactoActivo'];
  standard.forEach(key => allowed.add(key));
  const indicatorDates = ['Resultado', 'Logro', 'Impacto'].flatMap(kind => ['Inicio', 'Fin', 'Entrega'].map(part => `fecha${part}${kind}`));
  indicatorDates.forEach(key => allowed.add(key));
  const content = Object.fromEntries(FIELDS.map(key => [key, item[key] ?? (key === 'co_responsibles' ? [] : null)]));
  content.indicator = description(content.indicator) || null;
  const dateKeys = new Set((schema.fields || []).filter(field => ['date', 'dateonly'].includes(String(field.data_type).toLowerCase())).map(field => field.key));
  indicatorDates.forEach(key => dateKeys.add(key));
  content.custom_values = Object.fromEntries(Object.entries(item.custom_values || {})
    .filter(([key]) => allowed.has(key) && !INTERNAL.test(key) && !EXECUTION.test(key))
    .map(([key, value]) => [key, INDICATORS.has(key) ? description(value) : targetYear && dateKeys.has(key) ? projectDate(value) : value]));
  if (targetYear) {
    content.starts_on = projectDate(content.starts_on);
    content.ends_on = projectDate(content.ends_on);
  }
  return content;
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return typeof value === 'string' ? value.normalize('NFC').replace(/\s+/g, ' ').trim() : value;
}
const fingerprint = content => createHash('sha256').update(JSON.stringify(stable(content))).digest('hex');
const calendarYear = (now = new Date()) => Number(new Intl.DateTimeFormat('en', { timeZone: 'America/Bogota', year: 'numeric' }).format(now));

module.exports = { planningContent, fingerprint, shiftDate, calendarYear };
