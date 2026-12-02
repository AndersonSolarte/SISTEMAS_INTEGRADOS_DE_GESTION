function sendPlanningError(res, error) {
  const requested = Number(error.statusCode) || 500;
  const status = requested >= 400 && requested <= 599 ? requested : 500;
  const internal = status >= 500;
  return res.status(status).json({ success: false,
    message: internal ? 'No fue posible completar la operación. Inténtelo nuevamente.' : error.message || 'Solicitud no válida.',
    ...(!internal && error.data ? { data: error.data } : {}) });
}
module.exports = { sendPlanningError };
