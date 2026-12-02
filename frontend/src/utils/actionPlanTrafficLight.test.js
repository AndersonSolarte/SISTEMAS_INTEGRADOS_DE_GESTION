import { getActionPlanProgressTone } from './actionPlanTrafficLight';

describe('getActionPlanProgressTone', () => {
  test('returns no_data when hasData is false or value is missing/invalid', () => {
    expect(getActionPlanProgressTone(null)).toEqual({
      level: 'no_data',
      color: '#94a3b8',
      bg: '#f1f5f9',
      border: '#cbd5e1',
      status: 'SIN DATOS'
    });
    expect(getActionPlanProgressTone(undefined)).toMatchObject({ level: 'no_data', status: 'SIN DATOS' });
    expect(getActionPlanProgressTone('')).toMatchObject({ level: 'no_data', status: 'SIN DATOS' });
    expect(getActionPlanProgressTone('abc')).toMatchObject({ level: 'no_data', status: 'SIN DATOS' });
    expect(getActionPlanProgressTone(90, false)).toMatchObject({ level: 'no_data', status: 'SIN DATOS' });
  });

  test('returns sin_iniciar for zero or negative values', () => {
    expect(getActionPlanProgressTone(0)).toEqual({
      level: 'sin_iniciar',
      color: '#64748b',
      bg: '#f1f5f9',
      border: '#cbd5e1',
      status: 'SIN INICIAR'
    });
    expect(getActionPlanProgressTone(-5)).toMatchObject({ level: 'sin_iniciar', status: 'SIN INICIAR' });
  });

  test('returns iniciando (red) for values strictly between 0 and 50', () => {
    expect(getActionPlanProgressTone(0.01)).toEqual({
      level: 'iniciando',
      color: '#dc2626',
      bg: '#fee2e2',
      border: '#fca5a5',
      status: 'INICIANDO'
    });
    expect(getActionPlanProgressTone(41)).toMatchObject({ level: 'iniciando', color: '#dc2626', status: 'INICIANDO' });
    expect(getActionPlanProgressTone(49.99)).toMatchObject({ level: 'iniciando', color: '#dc2626', status: 'INICIANDO' });
  });

  test('returns avanzando (amber) for values from 50 to < 80', () => {
    expect(getActionPlanProgressTone(50)).toEqual({
      level: 'avanzando',
      color: '#d97706',
      bg: '#fef3c7',
      border: '#fcd34d',
      status: 'AVANZANDO'
    });
    expect(getActionPlanProgressTone(79.99)).toMatchObject({ level: 'avanzando', color: '#d97706', status: 'AVANZANDO' });
  });

  test('returns optimo (green) for values >= 80', () => {
    expect(getActionPlanProgressTone(80)).toEqual({
      level: 'optimo',
      color: '#059669',
      bg: '#d1fae5',
      border: '#6ee7b7',
      status: 'ÓPTIMO'
    });
    expect(getActionPlanProgressTone(91)).toMatchObject({ level: 'optimo', color: '#059669', bg: '#d1fae5', status: 'ÓPTIMO' });
    expect(getActionPlanProgressTone(100)).toMatchObject({ level: 'optimo', color: '#059669', status: 'ÓPTIMO' });
    expect(getActionPlanProgressTone(115)).toMatchObject({ level: 'optimo', color: '#059669', status: 'ÓPTIMO' });
  });
});
