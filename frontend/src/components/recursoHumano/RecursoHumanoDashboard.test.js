import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import RecursoHumanoDashboard from './RecursoHumanoDashboard';
import gestionInformacionService from '../../services/gestionInformacionService';

const mockSnackbar = jest.fn();
jest.mock('notistack', () => ({ useSnackbar: () => ({ enqueueSnackbar: mockSnackbar }) }));
jest.mock('../../services/gestionInformacionService', () => ({
  __esModule: true,
  default: { getEstadisticas: jest.fn() }
}));
jest.mock('recharts', () => ({ ...jest.requireActual('recharts'), ResponsiveContainer: () => null }));

test('abre el histórico desde el dashboard con el componente real y sus exportaciones', async () => {
  gestionInformacionService.getEstadisticas.mockResolvedValue({ data: { docentes: { rows: [{ anio: 2026, periodo: 'IP', docente: 'Docente', genero: 'M', programa: 'Derecho', total_docentes: 1 }] } } });
  render(<RecursoHumanoDashboard />);
  fireEvent.click(await screen.findByRole('button', { name: /Histórico y Tablas Estadísticas/ }));
  expect(await screen.findByText('Filtros del Histórico Profesores')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Exportar Excel' })).toHaveLength(5);
});
