// A save can create a new meeting or update its minute version. React state
// from before that save must not determine which document is sent for signing.
export async function actionPlanSigningMeeting({ currentMeeting, needsSave, save, reload }) {
  if (!needsSave) return currentMeeting;
  const result = await save();
  if (!result?.success) return null;
  if (!result.meeting_id) throw new Error('El guardado no devolvió el identificador del acta. Actualice el plan antes de habilitar las firmas.');
  const response = await reload();
  const meeting = response?.data?.meetings?.find((entry) => String(entry.id) === String(result.meeting_id));
  if (!meeting) throw new Error('El acta se guardó, pero no fue posible recuperar su versión reciente. Actualice el plan antes de habilitar las firmas.');
  return meeting;
}
