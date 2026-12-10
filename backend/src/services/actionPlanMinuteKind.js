const KINDS = ['formulation', 'monitoring_s1', 'monitoring_s2'];

function minuteKind(value = 'formulation') {
  if (!KINDS.includes(value)) throw Object.assign(new Error('Seleccione un tipo de acta del Plan de Acción válido.'), { statusCode: 422 });
  return value;
}

function periodForKind(periods, kind) {
  const slot = kind === 'monitoring_s1' ? 1 : kind === 'monitoring_s2' ? 2 : null;
  if (!slot) return null;
  const explicitSlot = (p) => ({ S1: 1, IP: 1, S2: 2, IIP: 2 }[String(p.code || '').trim().toUpperCase()]);
  const matches = periods.filter((p) => (explicitSlot(p) || Number(p.position)) === slot);
  if (matches.length !== 1) throw Object.assign(new Error(`Configure un único periodo de seguimiento S${slot} en esta vigencia.`), { statusCode: 422 });
  return matches[0];
}

const escapeText = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paragraph = (label, text) => `<p><strong>${escapeText(label)}</strong> ${escapeText(text).replace(/\r?\n/g, '<br>')}</p>`;

function monitoringRecords(items, period, kind) {
  const slot = kind === 'monitoring_s1' ? 1 : 2;
  return items.map((item) => {
    const custom = item.custom_values || {};
    const result = (item.monitoringResults || []).find((r) => !r.deleted_at && String(r.monitoring_period_id) === String(period.id));
    const official = custom.official_observations || {};
    const observation = Object.prototype.hasOwnProperty.call(official, period.id)
      ? official[period.id]?.text ?? ''
      : result ? result.observations ?? '' : custom[`observations_s${slot}`] ?? '';
    const progress = result?.physical_progress ?? custom[`progress_s${slot}`];
    return { code: item.code, activity: item.activity, indicator: item.indicator || 'No registrado', target: item.target || 'No registrada',
      progress: progress === null || progress === undefined || progress === '' ? null : progress,
      observation: String(observation).trim() };
  });
}

function monitoringSummary(context, items, period, kind, writing = null) {
  const slot = kind === 'monitoring_s1' ? 1 : 2;
  const records = monitoringRecords(items, period, kind);
  const lines = records.map((record, index) => {
    const analysis = writing?.activities?.find((entry) => entry.code === record.code)?.analysis;
    return `<h3>${index + 1}. ${escapeText(record.code)} — ${escapeText(record.activity)}</h3>`
      + paragraph('Indicador:', record.indicator) + paragraph('Meta:', record.target)
      + paragraph(`Avance S${slot}:`, record.progress === null ? 'Sin valoración registrada' : `${record.progress}%`)
      + paragraph(`Observaciones S${slot}:`, record.observation || 'Sin observaciones registradas en este corte.')
      + paragraph('Análisis del seguimiento:', analysis || (record.progress === null
        ? 'No se dispone de una valoración registrada para este corte; se requiere completar el reporte antes de emitir una conclusión sobre su avance.'
        : `El avance registrado para el corte S${slot} es ${record.progress}%. ${record.observation ? 'La valoración debe interpretarse junto con las observaciones consignadas.' : 'No se registró una observación que explique este avance; se propone completar su justificación y soporte.'}`));
  });
  const missing = records.filter((entry) => entry.progress === null).map((entry) => entry.code);
  const noObservations = records.filter((entry) => !entry.observation).map((entry) => entry.code);
  const conclusions = writing?.conclusions || [
    `Se revisaron ${records.length} actividades del corte S${slot} para la vigencia ${context.term}, a partir de los avances y las observaciones registrados.`,
    missing.length ? `Falta registrar la valoración de: ${missing.join(', ')}.` : 'Todas las actividades incluidas cuentan con una valoración en el corte seleccionado.',
    noObservations.length ? `Se identificaron actividades sin observaciones de contexto: ${noObservations.join(', ')}.` : 'Las actividades incluidas tienen observaciones registradas para contextualizar su avance.'
  ];
  const commitments = writing?.commitments || [
    ...(missing.length ? [`Completar la valoración del corte S${slot} de las actividades ${missing.join(', ')}.`] : []),
    ...(noObservations.length ? [`Documentar la justificación y los soportes del avance de ${noObservations.join(', ')}.`] : []),
    `Revisar las observaciones consignadas en S${slot} y acordar las acciones de seguimiento que correspondan. Los responsables y las fechas deberán definirse en la reunión.`
  ];
  return {
    objective: writing?.objective || `Seguimiento ${slot} del Plan de Acción ${context.action_plan}, vigencia ${context.term}. Revisar los avances y las observaciones del corte S${slot}.`,
    development: `<p>Se presenta la información registrada para el seguimiento ${slot} de ${escapeText(context.responsible_area || 'la dependencia')}, vigencia ${escapeText(context.term)}:</p>${lines.join('')}`,
    conclusions: `<h3>Conclusiones del seguimiento ${slot}</h3><ol>${conclusions.map((text) => `<li>${escapeText(text)}</li>`).join('')}</ol>`
      + `<h3>Compromisos propuestos para revisión</h3><ol>${commitments.map((text) => `<li>${escapeText(text)}</li>`).join('')}</ol>`,
    activities_analyzed: items.length,
    model: writing?.model || 'monitoring_records',
    type: kind,
    monitoring_period_id: period.id
  };
}

module.exports = { minuteKind, periodForKind, monitoringSummary, monitoringRecords };
