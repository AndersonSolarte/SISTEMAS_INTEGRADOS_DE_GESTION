import { minuteSignatureState } from './minuteSignatureState';

const meeting = { participants: [
  { id: 'p1', user_id: 10, name: 'Persona de Planeación', signature_required: true, status: 'invited' },
  { id: 'p2', user_id: 20, name: 'Líder del plan', signature_required: true, status: 'invited' },
  { id: 'p3', user_id: 30, name: 'Asistente', signature_required: false }
] };
test('offers signing only to the pending required participant of the current minute', () => {
  const minute = { status: 'signing', signatures: [] };
  expect(minuteSignatureState(meeting, minute, 10)).toEqual({ canSign: true, pendingNames: ['Persona de Planeación', 'Líder del plan'], signedCount: 0, requiredCount: 2 });
  expect(minuteSignatureState(meeting, minute, 30).canSign).toBe(false);
  expect(minuteSignatureState(meeting, minute, null).canSign).toBe(false);
  expect(minuteSignatureState(meeting, { ...minute, status: 'draft' }, 10).canSign).toBe(false);
});
test('switches to viewer when the refreshed minute includes the user signature while listing other pending people', () => {
  const minute = { status: 'signing', signatures: [{ participant_id: 'p1' }] };
  expect(minuteSignatureState(meeting, minute, 10)).toEqual({ canSign: false, pendingNames: ['Líder del plan'], signedCount: 1, requiredCount: 2 });
  expect(minuteSignatureState(meeting, { ...minute, status: 'finalized' }, 20).canSign).toBe(false);
});
test('recognizes signed participant status and tolerates missing data', () => {
  expect(minuteSignatureState({ participants: [{ ...meeting.participants[0], status: 'signed' }] }, { status: 'signing' }, 10).canSign).toBe(false);
  expect(minuteSignatureState(null, null, 10)).toEqual({ canSign: false, pendingNames: [], signedCount: 0, requiredCount: 0 });
});
