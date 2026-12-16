// Only the action-plan minute generator uses this conversion. Existing HTML
// keeps its formatting; plain generated text needs explicit HTML line breaks.
export function actionPlanMinuteRichText(value = '') {
  const text = String(value).trim();
  if (/<(?:p|div|h[23]|ol|ul|table|br|strong)\b/i.test(text)) return text;
  const escape = (part) => part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return text.split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph) => `<p>${escape(paragraph).replace(/\r?\n/g, '<br>')}</p>`).join('');
}

export function generatedActionPlanMinute(data = {}, fallbackObjective = '') {
  const emptyConclusions = data.conclusions_source === 'no_notes' && ['monitoring_s1', 'monitoring_s2'].includes(data.type);
  const objective = actionPlanMinuteRichText(data.objective || fallbackObjective);
  const development = actionPlanMinuteRichText(data.development || '');
  const conclusions = emptyConclusions ? '' : actionPlanMinuteRichText(data.conclusions || '');
  if (!objective || !development || (!emptyConclusions && !conclusions)) throw new Error('No se recibió un resumen completo.');
  return { objective, development, conclusions };
}
