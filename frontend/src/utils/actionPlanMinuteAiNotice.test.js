import { actionPlanMinuteAiNotice } from './actionPlanMinuteAiNotice';
test('explains known AI fallback reasons without hiding the successful draft generation', () => {
  expect(actionPlanMinuteAiNotice('timeout')).toContain('no respondió dentro del tiempo');
  expect(actionPlanMinuteAiNotice('not_configured')).toContain('no está configurada');
  expect(actionPlanMinuteAiNotice('rate_limit')).toContain('cuota disponible');
  expect(actionPlanMinuteAiNotice('authentication')).toContain('rechazó las credenciales');
  expect(actionPlanMinuteAiNotice('unknown raw secret')).not.toContain('unknown raw secret');
  expect(actionPlanMinuteAiNotice('invalid_response')).toContain('acta se generó desde los registros');
});
