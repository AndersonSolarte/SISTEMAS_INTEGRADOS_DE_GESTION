import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PlanAccionConsulta from './PlanAccionConsulta';
import strategicPlanningService from '../services/strategicPlanningService';
const mockEnqueue = jest.fn();
jest.mock('notistack', () => ({ useSnackbar: () => ({ enqueueSnackbar: mockEnqueue }) }));
jest.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 10, role: 'consulta' } }) }));
jest.mock('../services/strategicPlanningService', () => ({ getMyActionPlans: jest.fn(), getActionPlan: jest.fn() }));
jest.mock('../services/planAccionWorkflowService', () => ({ __esModule: true, default: { listarPendientes: jest.fn().mockResolvedValue({ data: [] }) }, ESTADOS_WORKFLOW: {} }));
const plans = ['a', 'b'].map((id, i) => ({ id, code: `2026-R${i + 1}`, title: `Plan ${id}`, status: 'active', is_within_schedule: true,
  term: { year: 2026, status: 'active', starts_on: '2000-01-01', ends_on: '2099-12-31', monitoringPeriods: [] },
  organizationalUnit: { name: `Dependencia ${id}` }, items: [], meetings: [], metadata: {} }));
const show = (path = '/dashboard/plan-accion-mi-plan') => render(<MemoryRouter initialEntries={[path]}><PlanAccionConsulta /></MemoryRouter>);

test('does not open either recognition during S1 even if the current advance is 100 percent', async () => {
  const plan = { ...plans[0], term: { ...plans[0].term, monitoringPeriods: [{ id: 's1', code: 'S1', position: 1 }] }, items: [{ id: 'first-cut', code: '2026-R1-001', activity: 'Actividad del primer corte', indicator: 'Indicador', monitoringResults: [{ monitoring_period_id: 's1', physical_progress: 100 }] }] };
  strategicPlanningService.getMyActionPlans.mockResolvedValueOnce({ data: [plan] });
  show('/dashboard/plan-accion-mi-plan?planId=a');
  expect(await screen.findByText('Actividad del primer corte')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByText('¡Enhorabuena!')).not.toBeInTheDocument();
});

test('recognizes completed legacy monitoring on leader reentry even with partial achievement and no individual indicator records', async () => {
  const plan = { ...plans[0], term: { ...plans[0].term, monitoringPeriods: [
    { id: 's1', code: 'S1', position: 1 }, { id: 's2', code: 'S2', position: 2 }
  ] }, items: [{ id: 'legacy', code: '2026-R74-001', activity: 'Actividad con avance parcial', indicator: 'Gestión',
    custom_values: { indicadorResultado: 'Gestión', indicadorLogro: 'Logro', monitoring_indicators: { s1: { resultado: { progress: 50 } } } },
    monitoringResults: [{ monitoring_period_id: 's1', physical_progress: 50 }, { monitoring_period_id: 's2', physical_progress: 0 }]
  }] };
  strategicPlanningService.getMyActionPlans.mockResolvedValueOnce({ data: [plan] });
  show('/dashboard/plan-accion-mi-plan?planId=a');
  expect(await screen.findByText('Gracias por su trabajo y dedicación')).toBeVisible();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.queryByText('¡Enhorabuena!')).not.toBeInTheDocument();
});

test('lists every activity without pagination and keeps the clicked row selected', async () => {
  const items = Array.from({ length: 12 }, (_, index) => ({ id: `activity-${index}`, code: `2026-R1-${index + 1}`, activity: `Actividad completa ${index + 1}`, indicator: 'Indicador', target: '100%', custom_values: {} }));
  render(<MemoryRouter><PlanAccionConsulta readOnly initialPlanData={{ ...plans[0], status: 'closed', items }} /></MemoryRouter>);
  expect(await screen.findByText('Actividad completa 12')).toBeTruthy();
  expect(screen.queryByText('Filas por página:')).toBeNull();
  const row = screen.getByText('Actividad completa 1').closest('tr');
  const container = row.closest('.MuiTableContainer-root');
  expect(container).toHaveStyle({ maxHeight: 'none', overflowX: 'auto', overflowY: 'hidden' });
  fireEvent.click(row);
  fireEvent.mouseLeave(row);
  expect(row).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(screen.getByText('Actividad completa 12').closest('tr'));
  expect(row).toHaveAttribute('aria-selected', 'false');
});
beforeEach(() => { strategicPlanningService.getMyActionPlans.mockResolvedValue({ data: plans }); });
afterEach(() => { jest.restoreAllMocks(); jest.clearAllMocks(); });

test('the chat stays at the bottom without reserving a lane or moving the content', async () => {
  show('/dashboard/plan-accion-mi-plan?planId=a');
  const button = await screen.findByRole('button', { name: 'Abrir chat del plan' });
  const header = screen.getByText('Plan a').closest('.MuiPaper-root');
  expect(within(header).queryByRole('button', { name: 'Abrir chat del plan' })).toBeNull();
  expect(getComputedStyle(button).position).toBe('fixed');
  expect(getComputedStyle(button.closest('.MuiStack-root')).paddingRight).not.toBe('76px');
  expect(button.closest('table')).toBeNull();
  expect(button).toHaveClass('MuiFab-root');
  fireEvent.click(button);
  expect(await screen.findByRole('dialog')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Abrir chat del plan' })).toBeNull();
});
test('shows both plans and allows returning to the list after opening one', async () => {
  show();
  const openButtons = await screen.findAllByRole('button', { name: 'Gestionar Plan y Evidencias' });
  expect(openButtons).toHaveLength(2);
  fireEvent.click(openButtons[1]);
  expect(await screen.findByLabelText('Cambiar de plan')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Volver a Mis Planes' }));
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'Gestionar Plan y Evidencias' })).toHaveLength(2));
  expect(strategicPlanningService.getMyActionPlans).toHaveBeenCalledTimes(1);
});
test('a notification opens its plan but does not trap the user there', async () => {
  show('/dashboard/plan-accion-mi-plan?planId=a');
  expect(await screen.findByRole('button', { name: 'Volver a Mis Planes' })).toBeTruthy();
  const selector = screen.getByLabelText('Cambiar de plan');
  jest.spyOn(selector.parentElement, 'getBoundingClientRect').mockReturnValue({ x: 100, y: 100, left: 100, top: 100, right: 350, bottom: 140, width: 250, height: 40, toJSON: () => ({}) });
  fireEvent.mouseDown(selector);
  fireEvent.click(await screen.findByRole('option', { name: '2026-R2 - Dependencia b' }));
  await waitFor(() => expect(screen.getByLabelText('Cambiar de plan')).toHaveTextContent('2026-R2'));
  fireEvent.click(screen.getByRole('button', { name: 'Volver a Mis Planes' }));
  expect(await screen.findAllByRole('button', { name: 'Gestionar Plan y Evidencias' })).toHaveLength(2);
});
test('no available plans preserves the closed-period message', async () => {
  strategicPlanningService.getMyActionPlans.mockResolvedValue({ data: plans.map(p => ({ ...p, is_within_schedule: false })) });
  show();
  expect(await screen.findByText(/Vigencia Cerrada o Fuera de Plazo Oficial/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Gestionar Plan y Evidencias' })).toBeNull();
});

test('an expired notification still lets the user select other available plans', async () => {
  show('/dashboard/plan-accion-mi-plan?planId=expired&openChat=true');
  expect(await screen.findAllByRole('button', { name: 'Gestionar Plan y Evidencias' })).toHaveLength(2);
  expect(strategicPlanningService.getActionPlan).not.toHaveBeenCalled();
});
test('a single plan opens directly and returning to the list does not reopen it', async () => {
  strategicPlanningService.getMyActionPlans.mockResolvedValue({ data: [plans[0]] });
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Volver a Mis Planes' }));
  expect(await screen.findAllByRole('button', { name: 'Gestionar Plan y Evidencias' })).toHaveLength(1);
  expect(strategicPlanningService.getMyActionPlans).toHaveBeenCalledTimes(1);
});
test('institutional read-only previews remain independent of the personal selection', async () => {
  render(<MemoryRouter><PlanAccionConsulta readOnly initialPlanData={{ ...plans[0], status: 'closed' }} /></MemoryRouter>);
  expect(await screen.findByText(/Modo Lectura/)).toBeTruthy();
  expect(strategicPlanningService.getMyActionPlans).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('Cambiar de plan')).toBeNull();
});

test('the action-plan minutes module lists concertation, S1 and S2 with their own repository links', async () => {
  const meetings = ['formulation', 'monitoring_s1', 'monitoring_s2'].map((type, index) => ({ id: `meeting-${index}`, type, title: `Documento ${index}`, starts_at: '2026-12-10T10:00:00Z', minuteVersions: [{ id: `minute-${index}`, version: 1, status: 'draft', content: { drive_file_url: `https://example.invalid/minute-${index}` } }] }));
  render(<MemoryRouter><PlanAccionConsulta readOnly initialPlanData={{ ...plans[0], status: 'closed', meetings }} /></MemoryRouter>);
  fireEvent.click(await screen.findByText('ACTAS DE REUNIÓN'));
  expect(await screen.findByText('Seguimiento 1')).toBeTruthy();
  expect(await screen.findByText('Seguimiento 2')).toBeTruthy();
  expect(await screen.findByText('Concertación')).toBeTruthy();
  expect(screen.getByText('Documento 1')).toBeTruthy();
  expect(screen.getByText('Documento 2')).toBeTruthy();
});
