import { actionPlanMinuteRichText } from './actionPlanMinuteRichText';
test('preserves explicit paragraphs and individual observation lines in generated plain text', () => {
  expect(actionPlanMinuteRichText('Actividad 1\nAvance: 50%\nObservaciones: revisar\n\nActividad 2')).toBe('<p>Actividad 1<br>Avance: 50%<br>Observaciones: revisar</p><p>Actividad 2</p>');
});
test('does not flatten structured HTML and escapes plain text', () => {
  expect(actionPlanMinuteRichText('<h3>Actividad</h3><p>Observación</p>')).toBe('<h3>Actividad</h3><p>Observación</p>');
  expect(actionPlanMinuteRichText('Avance < 100 & pendiente')).toBe('<p>Avance &lt; 100 &amp; pendiente</p>');
});
