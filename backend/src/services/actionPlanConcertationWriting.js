const escape = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paragraph = (label, value) => `<p><strong>${escape(label)}</strong> ${escape(value).replace(/\r?\n/g, '<br>')}</p>`;

const concertationRecords = (activities) => activities.map((activity, index) => ({
  code: activity.codigo || `ACT-${index + 1}`, activity: activity.actividad || 'Actividad institucional',
  indicator: activity.indicador || 'No registrado', indicator_type: activity.tipo_indicador || 'No registrado',
  target: activity.meta || 'No registrada', starts_on: activity.fecha_inicio || '', ends_on: activity.fecha_fin || '',
  co_responsibles: Array.isArray(activity.corresponsables) ? activity.corresponsables : [],
  deliverable: activity.campos_adicionales?.entregable || ''
}));

function concertationSummary(context, activities, writing = null) {
  const records = concertationRecords(activities);
  const development = `<p>Se presenta para concertación el Plan de Acción de ${escape(context.responsible_area || 'la dependencia')}, vigencia ${escape(context.term || 'no registrada')}, con ${records.length} actividades.</p>`
    + '<h3>Actividades objeto de concertación</h3>'
    + records.map((activity, index) => `<h3>${index + 1}. ${escape(activity.code)} — ${escape(activity.activity)}</h3>`
      + paragraph('Tipo de indicador:', activity.indicator_type)
      + paragraph('Indicador:', activity.indicator)
      + paragraph('Meta prevista:', activity.target)
      + paragraph('Plazo de ejecución:', `${activity.starts_on || 'Inicio no registrado'} al ${activity.ends_on || 'Fin no registrado'}`)
      + (activity.deliverable ? paragraph('Entregable previsto:', activity.deliverable) : '')
      + paragraph('Análisis para la concertación:', writing?.activities[index]?.analysis
        || 'Revisar la coherencia entre esta actividad, su indicador, su meta y el plazo registrado. Precisar durante la reunión los compromisos de ejecución y la forma de verificar su cumplimiento.')
    ).join('');
  const missing = records.filter((record) => !record.starts_on || !record.ends_on).map((record) => record.code);
  const conclusions = writing?.conclusions || [
    `El instrumento reúne ${records.length} actividades para la vigencia ${context.term || 'indicada'}, con sus indicadores y metas previstos. Su validación corresponde a los participantes de la reunión.`,
    missing.length ? `Se requiere precisar el plazo registrado de ${missing.join(', ')}.` : 'Las actividades incluidas cuentan con fechas registradas para revisar su programación.',
    'La concertación se refiere a la planificación de las actividades; no constituye una certificación de ejecución ni de cumplimiento.'
  ];
  const commitments = writing?.commitments || records.map((record) => `Revisar y validar la programación de ${record.code}: ${record.activity}. Confirmar la meta, los soportes previstos y los responsables de ejecución conforme al plan.`);
  const list = (entries) => `<ol>${entries.map((entry) => `<li>${escape(entry)}</li>`).join('')}</ol>`;
  return {
    objective: writing?.objective || `Concertar las ${records.length} actividades del Plan de Acción ${context.action_plan || ''} de ${context.responsible_area || 'la dependencia'}, vigencia ${context.term || 'indicada'}, revisando sus indicadores, metas, plazos y compromisos de ejecución.`,
    development,
    conclusions: `<h3>Conclusiones de la concertación</h3>${list(conclusions)}<h3>Compromisos propuestos para validar en la reunión</h3>${list(commitments)}`,
    activities_analyzed: records.length, model: writing?.model || 'structured_concertation_records',
    type: 'formulation'
  };
}

module.exports = { concertationRecords, concertationSummary };
