export function actionPlanMinuteAiNotice(reason) {
  const reasons = {
    not_configured: 'La integración de IA no está configurada en este entorno.',
    authentication: 'El servicio de IA rechazó las credenciales configuradas.',
    rate_limit: 'El servicio de IA alcanzó su límite de uso o cuota disponible.',
    model_configuration: 'El servicio de IA no aceptó la configuración del modelo.',
    provider_unavailable: 'El servicio de IA no está disponible temporalmente.',
    timeout: 'La IA no respondió dentro del tiempo disponible.',
    connection_error: 'No fue posible conectar con el servicio de IA.',
    incomplete_response: 'La respuesta de IA quedó incompleta.',
    invalid_response: 'La respuesta de IA no incluyó una estructura válida para todas las actividades.',
    invalid_notebook_response: 'La respuesta de IA no conservó todos los puntos o las cifras de las notas.'
  };
  return `El acta se generó desde los registros, sin asistencia de IA. ${reasons[reason] || reasons.invalid_response} Puede revisar y ajustar el borrador.`;
}
