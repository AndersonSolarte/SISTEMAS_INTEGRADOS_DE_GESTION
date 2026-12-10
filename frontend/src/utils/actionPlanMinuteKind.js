export const ACTION_PLAN_MINUTE_KINDS = [
  { value: 'formulation', label: 'Concertación del Plan de Acción', generateLabel: 'Generar desde actividades' },
  { value: 'monitoring_s1', label: 'Acta de seguimiento 1', generateLabel: 'Generar desde el primer seguimiento' },
  { value: 'monitoring_s2', label: 'Acta de seguimiento 2', generateLabel: 'Generar desde el segundo seguimiento' }
];

export const actionPlanMinuteKind = (meeting = {}, periods = []) => {
  if (ACTION_PLAN_MINUTE_KINDS.some((kind) => kind.value === meeting.type)) return meeting.type;
  if (meeting.type === 'monitoring') {
    const period = periods.find((entry) => String(entry.id) === String(meeting.monitoring_period_id));
    const slot = { S1: 1, IP: 1, S2: 2, IIP: 2 }[String(period?.code || '').toUpperCase()] || Number(period?.position);
    if ([1, 2].includes(slot)) return `monitoring_s${slot}`;
  }
  return 'formulation';
};

export const actionPlanMinuteConfig = (kind) => ACTION_PLAN_MINUTE_KINDS.find((entry) => entry.value === kind) || ACTION_PLAN_MINUTE_KINDS[0];

// Repository tables consume the persisted meeting type, not its display title.
export const actionPlanMinuteRepositoryType = (meeting = {}, periods = []) => {
  const raw = meeting.type || meeting.meeting_type;
  if (['monitoring_s1', 'monitoring_s2'].includes(raw)) return raw;
  if (raw === 'monitoring') {
    const kind = actionPlanMinuteKind({ ...meeting, type: raw }, periods);
    return kind === 'formulation' ? 'monitoring' : kind;
  }
  return 'concertation';
};

export const actionPlanMinuteRepositoryLabel = (type) => ({
  concertation: 'Concertación', monitoring: 'Seguimiento',
  monitoring_s1: 'Seguimiento 1', monitoring_s2: 'Seguimiento 2'
}[type] || 'Concertación');
