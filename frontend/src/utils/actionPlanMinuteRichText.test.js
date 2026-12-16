import { actionPlanMinuteRichText, generatedActionPlanMinute } from './actionPlanMinuteRichText';
test('preserves explicit paragraphs and individual observation lines in generated plain text', () => {
  expect(actionPlanMinuteRichText('Actividad 1\nAvance: 50%\nObservaciones: revisar\n\nActividad 2')).toBe('<p>Actividad 1<br>Avance: 50%<br>Observaciones: revisar</p><p>Actividad 2</p>');
});
test('accepts intentionally blank conclusions for S1 and S2 without retaining previous or generated text', () => {
  for (const type of ['monitoring_s1', 'monitoring_s2']) {
    expect(generatedActionPlanMinute({ type, objective: 'Objetivo', development: 'Desarrollo', conclusions: 'Texto que debe quedar vacío', conclusions_source: 'no_notes' })).toEqual({ objective: '<p>Objetivo</p>', development: '<p>Desarrollo</p>', conclusions: '' });
  }
});
test('still requires objective/development and does not accept unexpected blank concertation conclusions', () => {
  expect(() => generatedActionPlanMinute({ type: 'monitoring_s1', conclusions_source: 'no_notes' })).toThrow();
  expect(() => generatedActionPlanMinute({ type: 'formulation', objective: 'Objetivo', development: 'Desarrollo', conclusions_source: 'no_notes' })).toThrow();
});
test('does not flatten structured HTML and escapes plain text', () => {
  expect(actionPlanMinuteRichText('<h3>Actividad</h3><p>Observación</p>')).toBe('<h3>Actividad</h3><p>Observación</p>');
  expect(actionPlanMinuteRichText('Avance < 100 & pendiente')).toBe('<p>Avance &lt; 100 &amp; pendiente</p>');
});
