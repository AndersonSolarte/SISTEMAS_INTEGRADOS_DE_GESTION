/**
 * Escala cromática unificada del semáforo entre el Tablero de Control Estratégico
 * y las tablas de Planes de Acción (S1, S2 y Cumplimiento).
 *
 * Umbrales:
 * - >= 80%: ÓPTIMO (verde)
 * - >= 50%: AVANZANDO (ámbar)
 * - > 0%: INICIANDO (rojo)
 * - <= 0%: SIN INICIAR (gris)
 * - Sin datos / null: SIN DATOS (gris claro)
 */
export const getActionPlanProgressTone = (value, hasData = true) => {
  if (!hasData || value === null || value === undefined || value === '') {
    return {
      level: 'no_data',
      color: '#94a3b8',
      bg: '#f1f5f9',
      border: '#cbd5e1',
      status: 'SIN DATOS'
    };
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return {
      level: 'no_data',
      color: '#94a3b8',
      bg: '#f1f5f9',
      border: '#cbd5e1',
      status: 'SIN DATOS'
    };
  }

  if (numeric >= 80) {
    return {
      level: 'optimo',
      color: '#059669',
      bg: '#d1fae5',
      border: '#6ee7b7',
      status: 'ÓPTIMO'
    };
  }

  if (numeric >= 50) {
    return {
      level: 'avanzando',
      color: '#d97706',
      bg: '#fef3c7',
      border: '#fcd34d',
      status: 'AVANZANDO'
    };
  }

  if (numeric > 0) {
    return {
      level: 'iniciando',
      color: '#dc2626',
      bg: '#fee2e2',
      border: '#fca5a5',
      status: 'INICIANDO'
    };
  }

  return {
    level: 'sin_iniciar',
    color: '#64748b',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    status: 'SIN INICIAR'
  };
};

export default getActionPlanProgressTone;
