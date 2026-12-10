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

function monitoringRecords(items, period, kind, periods = []) {
  const slot = kind === 'monitoring_s1' ? 1 : 2;
  const previousPeriod = slot === 2 && periods.length ? periodForKind(periods, 'monitoring_s1') : null;
  const numericProgress = (value) => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const number = Number(String(value).replace(',', '.'));
    return Number.isFinite(number) ? Math.max(0, number) : null;
  };
  return items.map((item) => {
    const custom = item.custom_values || {};
    const result = (item.monitoringResults || []).find((r) => !r.deleted_at && String(r.monitoring_period_id) === String(period.id));
    const official = custom.official_observations || {};
    const observation = Object.prototype.hasOwnProperty.call(official, period.id)
      ? official[period.id]?.text ?? ''
      : result ? result.observations ?? '' : custom[`observations_s${slot}`] ?? '';
    const progress = numericProgress(result?.physical_progress ?? custom[`progress_s${slot}`]);
    const previousResult = previousPeriod && (item.monitoringResults || []).find((row) => !row.deleted_at && String(row.monitoring_period_id) === String(previousPeriod.id));
    const previousProgress = slot === 2 ? numericProgress(previousResult?.physical_progress ?? custom.progress_s1) : null;
    return { code: item.code, activity: item.activity, indicator: item.indicator || 'No registrado', target: item.target || 'No registrada',
      progress,
      completion_stage: slot === 1 ? (progress !== null && progress >= 100 ? 's1' : null)
        : previousProgress !== null && previousProgress >= 100 ? 's1'
          : previousProgress !== null && progress !== null && previousProgress + progress >= 100 ? 's2' : null,
      ...(slot === 2 ? { s1_progress: previousProgress, s2_progress: progress,
        accumulated_progress: previousProgress === null && progress === null ? null : Number(((previousProgress ?? 0) + (progress ?? 0)).toFixed(2)),
        missing_cuts: [previousProgress === null ? 'S1' : null, progress === null ? 'S2' : null].filter(Boolean) } : {}),
      observation: String(observation).trim() };
  });
}

function monitoringSummary(context, items, period, kind, writing = null, periods = []) {
  const slot = kind === 'monitoring_s1' ? 1 : 2;
  const records = monitoringRecords(items, period, kind, periods);
  const percent = (value) => value === null ? 'Sin valoración registrada' : `${value}%`;
  const accumulatedAnalysis = (record) => {
    if (record.completion_stage === 's1') return `La actividad alcanzó el 100% de cumplimiento cuantitativo durante el primer seguimiento, con un avance registrado del ${percent(record.s1_progress)}. ${record.s2_progress === null ? 'El cumplimiento registrado en S1 se conserva como antecedente; se encuentra pendiente el registro de la valoración correspondiente al segundo corte.' : record.s2_progress === 0 ? 'Al segundo corte, se mantiene el cumplimiento registrado en el primer seguimiento.' : `Durante el segundo seguimiento se reportó un avance adicional del ${percent(record.s2_progress)}.`} El cumplimiento acumulado registrado corresponde al ${percent(record.accumulated_progress)}.${record.accumulated_progress > 100 ? ' El resultado superior al 100% corresponde a un sobrecumplimiento cuantitativo.' : ''} Las observaciones del segundo seguimiento complementan la valoración de cierre y la revisión de los soportes correspondientes.`;
    if (record.missing_cuts.length) {
      const pending = record.missing_cuts.length === 2
        ? 'Las valoraciones del primer y segundo seguimiento se encuentran pendientes de registro.'
        : `La valoración del ${record.missing_cuts[0] === 'S1' ? 'primer' : 'segundo'} seguimiento se encuentra pendiente de registro.`;
      return `${record.accumulated_progress === null ? '' : `El avance general registrado a la fecha es del ${percent(record.accumulated_progress)}. `}${pending} La consolidación del avance general se completará con el registro de las valoraciones pendientes.`;
    }
    if (record.s1_progress === 0 && record.s2_progress === 0) return 'Al cierre del segundo seguimiento, la actividad no fue ejecutada y no se alcanzó el cumplimiento previsto.';
    if (record.s2_progress === 0) return `Al cierre del segundo seguimiento, la actividad presenta un avance general del ${percent(record.accumulated_progress)}, resultado de la sumatoria de los avances registrados en el primer y segundo periodo académico.`;
    const outcome = record.accumulated_progress >= 100
      ? record.accumulated_progress > 100 ? 'Este registro representa un sobrecumplimiento cuantitativo de la actividad.' : 'Con estos registros, la actividad alcanza el 100% de cumplimiento cuantitativo acumulado.'
      : `Al cierre de los dos periodos académicos, la actividad alcanzó un cumplimiento acumulado del ${percent(record.accumulated_progress)} respecto de la meta prevista.`;
    return `En el seguimiento 1 se registró un avance del ${percent(record.s1_progress)} y en el seguimiento 2 un ${percent(record.s2_progress)} adicional, para un cumplimiento acumulado del ${percent(record.accumulated_progress)}. ${outcome}${record.completion_stage === 's2' ? ' El cumplimiento se alcanza durante el segundo seguimiento.' : ''} La valoración se contextualiza con las observaciones del seguimiento 2 y los soportes correspondientes.`;
  };
  const lines = records.map((record, index) => {
    const analysis = writing?.activities?.find((entry) => entry.code === record.code)?.analysis;
    return `<h3>${index + 1}. ${escapeText(record.code)} — ${escapeText(record.activity)}</h3>`
      + paragraph('Indicador:', record.indicator) + paragraph('Meta:', record.target)
      + (slot === 2 ? paragraph('Avance S1:', percent(record.s1_progress)) + paragraph('Avance S2:', percent(record.s2_progress))
        + paragraph('Cumplimiento acumulado (S1 + S2):', percent(record.accumulated_progress)) : paragraph('Avance S1:', percent(record.progress)))
      + paragraph(`Observaciones S${slot}:`, record.observation || 'Sin observaciones registradas en este corte.')
      + (slot === 1 ? paragraph('Balance del primer seguimiento:', record.progress === null
        ? 'No hay una valoración registrada para determinar el cumplimiento de la actividad.'
        : record.progress >= 100 ? `La actividad cumplió el 100% cuantitativo en el seguimiento 1.${record.progress > 100 ? ` El avance de ${percent(record.progress)} representa sobrecumplimiento.` : ''} Este resultado se contextualiza con las observaciones y los soportes del corte.`
          : record.progress === 0 ? 'Durante el primer periodo académico, la actividad no fue ejecutada. Su ejecución se continuará durante el segundo periodo académico, de acuerdo con la programación y las observaciones registradas.'
            : `Al cierre del primer seguimiento, la actividad presenta un avance reportado del ${percent(record.progress)}. Su ejecución continúa en proceso, de acuerdo con la programación y las observaciones registradas para el corte.`) : '')
      + (slot === 2 ? paragraph('Balance acumulado:', accumulatedAnalysis(record)) : '')
      + paragraph('Análisis del seguimiento:', analysis || (record.progress === null
        ? `La valoración del ${slot === 1 ? 'primer' : 'segundo'} seguimiento se encuentra pendiente de registro. El análisis del corte se complementará con dicha valoración y las observaciones correspondientes.`
        : slot === 2 ? 'Revisar las observaciones de cierre en relación con el balance acumulado anterior y verificar los soportes del avance registrado.' : `El avance registrado para el corte S${slot} es ${record.progress}%. ${record.observation ? 'La valoración debe interpretarse junto con las observaciones consignadas.' : 'No se registró una observación que explique este avance; se propone completar su justificación y soporte.'}`));
  });
  const missing = records.filter((entry) => slot === 2 ? entry.missing_cuts.length > 0 : entry.progress === null).map((entry) => entry.code);
  const noObservations = records.filter((entry) => !entry.observation).map((entry) => entry.code);
  const completed = records.filter((record) => record.completion_stage).map((record) => record.code);
  const previouslyCompleted = slot === 2 ? records.filter((record) => record.completion_stage === 's1').map((record) => record.code) : [];
  const completedAtClose = slot === 2 ? records.filter((record) => record.completion_stage === 's2').map((record) => record.code) : [];
  const conclusions = [
    ...(slot === 1 && completed.length ? [`Cumplieron o superaron el 100% cuantitativo durante S1: ${completed.join(', ')}.`] : []),
    ...(previouslyCompleted.length ? [`Las actividades ${previouslyCompleted.join(', ')} alcanzaron el 100% de cumplimiento cuantitativo durante el primer seguimiento. Su valoración en el segundo corte conserva este resultado y se complementa con las observaciones de cierre correspondientes.`] : []),
    ...(completedAtClose.length ? [`Alcanzaron el cumplimiento con la suma S1 + S2 durante el segundo seguimiento: ${completedAtClose.join(', ')}.`] : []),
    ...(slot === 2 ? [`El seguimiento 2 evalúa el cumplimiento acumulado mediante la suma S1 + S2. ${completed.length ? `Alcanzan o superan el 100% cuantitativo: ${completed.join(', ')}.` : 'Ninguna actividad con ambos cortes registrados alcanza el 100% cuantitativo.'}`] : []),
    ...(writing?.conclusions || [
    `Se revisaron ${records.length} actividades del corte S${slot} para la vigencia ${context.term}, a partir de los avances y las observaciones registrados.`,
    missing.length ? `Falta registrar la valoración de: ${missing.join(', ')}.` : 'Todas las actividades incluidas cuentan con una valoración en el corte seleccionado.',
    noObservations.length ? `Se identificaron actividades sin observaciones de contexto: ${noObservations.join(', ')}.` : 'Las actividades incluidas tienen observaciones registradas para contextualizar su avance.'
    ])
  ];
  const commitments = writing?.commitments || [
    ...(missing.length ? [`Completar las valoraciones pendientes ${slot === 2 ? 'de S1 o S2' : 'del corte S1'} de las actividades ${missing.join(', ')}.`] : []),
    ...(noObservations.length ? [`Documentar la justificación y los soportes del avance de ${noObservations.join(', ')}.`] : []),
    `Revisar las observaciones consignadas en S${slot} y acordar las acciones de seguimiento que correspondan. Los responsables y las fechas deberán definirse en la reunión.`
  ];
  return {
    objective: writing?.objective || `Seguimiento ${slot} del Plan de Acción ${context.action_plan}, vigencia ${context.term}. ${slot === 2 ? 'Evaluar el cumplimiento acumulado S1 + S2, contextualizado con las observaciones del segundo seguimiento.' : 'Revisar los avances y las observaciones del corte S1.'}`,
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
