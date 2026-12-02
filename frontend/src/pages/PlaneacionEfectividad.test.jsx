import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PlaneacionEfectividad from './PlaneacionEfectividad';
import { ROLES } from '../constants/roles';

const mockUseAuth = jest.fn();
const mockPrefetchPedLiveStatistics = jest.fn();

jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth()
}));

jest.mock('./StrategicPlanningPlatform', () => ({
  __esModule: true,
  default: ({ onBack }) => (
    <div data-testid="strategic-planning-platform">
      <span>Plataforma Planes de Acción Mock</span>
      {onBack ? (
        <button type="button" onClick={onBack}>
          Volver desde Plataforma
        </button>
      ) : (
        <span>Sin boton volver plataforma</span>
      )}
    </div>
  )
}));

jest.mock('../components/planeacionEstrategica/PedLiveStatisticsDashboard', () => ({
  __esModule: true,
  prefetchPedLiveStatistics: (...args) => mockPrefetchPedLiveStatistics(...args),
  default: ({ onBack }) => (
    <div data-testid="ped-live-statistics-dashboard">
      <span>Tablero de Control Mock</span>
      {onBack ? (
        <button type="button" onClick={onBack}>
          Volver desde Tablero
        </button>
      ) : (
        <span>Sin boton volver tablero</span>
      )}
    </div>
  )
}));

const renderHub = (initialEntry = '/dashboard/planeacion-efectividad') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PlaneacionEfectividad />
    </MemoryRouter>
  );

describe('PlaneacionEfectividad', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        id: 1,
        role: ROLES.ADMINISTRADOR,
        allowedPlanAccionDashboards: []
      }
    });
  });

  test('muestra las dos tarjetas ejecutivas con el sello CESMAG y oculta el módulo retirado', () => {
    renderHub();

    expect(screen.getByAltText('Escudo Universidad CESMAG')).toBeInTheDocument();
    expect(screen.getByText('Gestión de Planes de Acción')).toBeInTheDocument();
    expect(
      screen.getByText(/Formulación, seguimiento operativo, evidencias y gestión integral de planes de acción por vigencia/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresar a Planes de Acción')).toBeInTheDocument();

    expect(screen.getByText('Tablero de Control Estratégico')).toBeInTheDocument();
    expect(
      screen.getByText(/Indicadores en tiempo real, semáforos de cumplimiento y analítica consolidada del PED/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresar al Tablero de Control')).toBeInTheDocument();

    expect(screen.queryByText('Estadística Planes de Acción')).not.toBeInTheDocument();
    expect(screen.queryByText('CONSOLIDADO GENERAL')).not.toBeInTheDocument();
    expect(screen.queryByText('Ingresar a Estadísticas')).not.toBeInTheDocument();
  });

  test('ingresa al Tablero de Control Estratégico y permite regresar al selector de dos tarjetas', () => {
    renderHub();

    fireEvent.click(screen.getByText('Tablero de Control Estratégico'));
    expect(screen.getByTestId('ped-live-statistics-dashboard')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Volver desde Tablero'));
    expect(screen.queryByTestId('ped-live-statistics-dashboard')).not.toBeInTheDocument();
    expect(screen.getByText('Gestión de Planes de Acción')).toBeInTheDocument();
    expect(screen.getByText('Tablero de Control Estratégico')).toBeInTheDocument();
  });

  test('ingresa a Gestión de Planes de Acción y soporta activación por teclado (Enter)', () => {
    renderHub();

    const accionCard = screen.getByRole('button', { name: 'Ingresar a Gestión de Planes de Acción' });
    fireEvent.keyDown(accionCard, { key: 'Enter' });
    expect(screen.getByTestId('strategic-planning-platform')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Volver desde Plataforma'));
    expect(screen.queryByTestId('strategic-planning-platform')).not.toBeInTheDocument();

    const tableroCard = screen.getByRole('button', { name: 'Ingresar al Tablero de Control Estratégico' });
    fireEvent.keyDown(tableroCard, { key: 'Enter' });
    expect(screen.getByTestId('ped-live-statistics-dashboard')).toBeInTheDocument();
  });

  test('usuario con solo permiso plan_accion_estadistica entra automáticamente al Tablero de Control sin onBack y dispara prefetch', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 25,
        role: ROLES.CONSULTA,
        allowedPlanAccionDashboards: ['plan_accion_estadistica']
      }
    });

    renderHub();

    expect(screen.getByTestId('ped-live-statistics-dashboard')).toBeInTheDocument();
    expect(screen.getByText('Sin boton volver tablero')).toBeInTheDocument();
    expect(mockPrefetchPedLiveStatistics).toHaveBeenCalled();
  });

  test('usuario sin permisos visualiza la alerta de advertencia y ninguna tarjeta', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 30,
        role: ROLES.CONSULTA,
        allowedPlanAccionDashboards: []
      }
    });

    renderHub();

    expect(
      screen.getByText(/No tienes permisos asignados para ingresar a los submódulos de Plan de Acción/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('Gestión de Planes de Acción')).not.toBeInTheDocument();
    expect(screen.queryByText('Tablero de Control Estratégico')).not.toBeInTheDocument();
  });

  test('cuando la ruta incluye ?planId=42 abre directamente Gestión de Planes de Acción', () => {
    renderHub('/dashboard/planeacion-efectividad?planId=42');

    expect(screen.getByTestId('strategic-planning-platform')).toBeInTheDocument();
    expect(screen.queryByText('Seleccione un submódulo para ingresar')).not.toBeInTheDocument();
  });
});
