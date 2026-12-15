export function minuteSignatureState(meeting, minute, userId) {
  const required = (meeting?.participants || []).filter(p => p.signature_required);
  const signatures = minute?.signatures || [];
  const pending = required.filter(p => p.status !== 'signed' && !signatures.some(s => String(s.participant_id) === String(p.id)));
  return {
    canSign: minute?.status === 'signing' && Boolean(userId) && pending.some(p => String(p.user_id) === String(userId)),
    pendingNames: pending.map(p => p.name || p.nombre || 'Participante'),
    signedCount: required.length - pending.length,
    requiredCount: required.length
  };
}
