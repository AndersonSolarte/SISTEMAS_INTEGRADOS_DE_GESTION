import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AnnualProjectionStatus from './AnnualProjectionStatus';
import service from '../services/strategicPlanningService';
jest.mock('../services/strategicPlanningService', () => ({ annualProjections: jest.fn(), reviewAnnualProjection: jest.fn() }));
const row = { id: 'job', source_plan_code: '2026-R32', source_year: 2026, target_year: 2027, status: 'pending_review',
  schema_fields: [], snapshot: { activity: 'Actividad trasladada' }, projection: { activity: 'Actividad trasladada', indicator: 'Informe',
    target: '100%', starts_on: '2027-01-01', ends_on: '2027-12-31', custom_values: {} } };
beforeEach(() => jest.resetAllMocks());

test('planning reviews the projected values and approves a new official-plan incorporation', async () => {
  service.annualProjections.mockResolvedValueOnce({ data: { rows: [row], total: 1 } });
  service.reviewAnnualProjection.mockResolvedValue({ data: { status: 'approved' } });
  const onResolved = jest.fn();
  render(<AnnualProjectionStatus pedId="PED-A" role="planeacion_efectividad" onResolved={onResolved} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ver pendientes' }));
  fireEvent.click(screen.getByRole('button', { name: 'Revisar' }));
  expect(screen.getByText('2027-01-01')).toBeVisible();
  service.annualProjections.mockResolvedValue({ data: { rows: [], total: 0 } });
  fireEvent.click(screen.getByRole('button', { name: 'Aprobar incorporación' }));
  await waitFor(() => expect(service.reviewAnnualProjection).toHaveBeenCalledWith('job', 'approve'));
  await waitFor(() => expect(onResolved).toHaveBeenCalled());
});

test('administrators can see retries and pending reviews but cannot approve them from the panel', async () => {
  service.annualProjections.mockResolvedValue({ data: { rows: [row, { ...row, id: 'retry', status: 'retrying', last_error: 'Responsable pendiente de configuración.' }], total: 2 } });
  render(<AnnualProjectionStatus pedId="PED-A" role="administrador" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ver pendientes' }));
  expect(screen.getByText('Responsable pendiente de configuración.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Revisar' }));
  expect(screen.queryByRole('button', { name: 'Aprobar incorporación' })).not.toBeInTheDocument();
  expect(service.reviewAnnualProjection).not.toHaveBeenCalled();
});

test('other roles never request projection data', () => {
  render(<AnnualProjectionStatus pedId="PED-A" role="consulta" />);
  expect(service.annualProjections).not.toHaveBeenCalled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
