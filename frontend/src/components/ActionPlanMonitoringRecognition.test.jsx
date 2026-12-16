import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ActionPlanMonitoringRecognition from './ActionPlanMonitoringRecognition';
import { actionPlanMonitoringCoverage } from '../utils/actionPlanMonitoringCoverage';

beforeEach(() => localStorage.clear());
const plan = { id: 'plan', organizationalUnit: { name: 'Dependencia' }, term: { year: 2026 } };
const complete = { percent: 100, expected: 12, recorded: 12, completedActivities: 6, secondPeriodRecorded: 6, complete: true, pending: [] };
test('opens in planning after the last saved valuation and again on plan reentry, without reopening on polling', () => {
  const props = { enabled: true, userId: 'leader', plan, coverage: { ...complete, percent: 91, recorded: 11, complete: false }, showCard: false };
  const { rerender } = render(<ActionPlanMonitoringRecognition {...props} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  rerender(<ActionPlanMonitoringRecognition {...props} coverage={complete} />);
  expect(screen.getByText('Gracias por su trabajo y dedicación')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al plan' }));
  rerender(<ActionPlanMonitoringRecognition {...props} coverage={{ ...complete }} />);
  expect(screen.queryByText('Gracias por su trabajo y dedicación')).not.toBeVisible();
  rerender(<ActionPlanMonitoringRecognition {...props} enabled={false} coverage={complete} />);
  rerender(<ActionPlanMonitoringRecognition {...props} coverage={complete} />);
  expect(screen.getByText('Gracias por su trabajo y dedicación')).toBeVisible();
});
test('opens for the leader on entry with complete monitoring and gives priority to the existing goal celebration', async () => {
  const { rerender } = render(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={complete} />);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  rerender(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={complete} goalComplete />);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
test('lists pending valuations rather than celebrating incomplete monitoring', () => {
  render(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={{ ...complete, percent: 91, complete: false, pending: ['2026-R74-001 · Logro · S2'] }} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('2026-R74-001 · Logro · S2')).toBeInTheDocument();
});
test('a registered zero activity still receives institutional recognition with the university crest and office signature', () => {
  const coverage = actionPlanMonitoringCoverage([{ indicator: 'Indicador', monitoringResults: [{ monitoring_period_id: 's2', physical_progress: 0 }] }], [{ id: 's2', code: 'S2', position: 2 }]);
  render(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={coverage} globalProgress={0} />);
  expect(screen.getByRole('dialog', { name: 'Gracias por su trabajo y dedicación' })).toBeInTheDocument();
  expect(screen.getByAltText('Escudo Universidad CESMAG')).toBeVisible();
  expect(screen.getByText('Atentamente,')).toBeVisible();
  expect(screen.getByText('Dirección de Planeación y Aseguramiento de la Calidad')).toBeVisible();
  expect(screen.getByText('0,00 %')).toBeVisible();
  expect(screen.getByText('Cordial saludo de paz y bien.')).toBeVisible();
  expect(screen.getByText('Estimado(a) líder del Plan de Acción de Dependencia:')).toBeVisible();
});
test('S1 completion shows normal coverage without recognition until S2 is recorded', () => {
  const { rerender } = render(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={{ ...complete, secondPeriodRecorded: 0 }} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  rerender(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={complete} />);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.queryByText(/Este reconocimiento destaca el reporte/)).not.toBeInTheDocument();
});
test('shows the actual global score independently of the completed monitoring percentage', () => {
  render(<ActionPlanMonitoringRecognition enabled userId="leader" plan={plan} coverage={complete} globalProgress={41.83} />);
  expect(screen.getByText('Cumplimiento global alcanzado')).toBeVisible();
  expect(screen.getByText('41,83 %')).toBeVisible();
  expect(screen.queryByText('100,00 %')).not.toBeInTheDocument();
});
