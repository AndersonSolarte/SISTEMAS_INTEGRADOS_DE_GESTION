import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TextField } from '@mui/material';
import ActionItemChangeReviewPanel from './ActionItemChangeReviewPanel';
import api from '../services/strategicPlanningService';
jest.mock('../services/strategicPlanningService', () => ({ __esModule: true, default: { listItemChanges: jest.fn(), approveItemChange: jest.fn() } }));
jest.mock('notistack', () => ({ useSnackbar: () => ({ enqueueSnackbar: jest.fn() }) }));
const request = { id: 'request', action_item_id: 'item', action_plan_id: 'plan', status: 'pending', revision: 3, base_snapshot: { code: '2026-R74-001' },
  changes: [{ key: 'activity', label: 'Actividad', before: 'Texto anterior oficial', after: 'Texto nuevo propuesto' }], history: [{ action: 'saved', actor_name: 'Administrador', created_at: '2026-11-30T12:00:00Z', revision: 3, changes: [] }] };
beforeEach(() => { jest.clearAllMocks(); api.listItemChanges.mockResolvedValue({ data: [request] }); api.approveItemChange.mockResolvedValue({ data: { email_delivery: { success: true } } }); });

test('leaders cannot load or view pending revisions', () => {
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'consulta' }} />);
  expect(api.listItemChanges).not.toHaveBeenCalled();
  expect(screen.queryByText('Texto nuevo propuesto')).toBeNull();
});
test('administrator can edit the proposal without displaying trace or comparisons', async () => {
  const edit = jest.fn();
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'administrador' }} onEdit={edit} />);
  await screen.findByRole('button', { name: 'Modificar propuesta' });
  expect(screen.queryByText('Texto anterior oficial')).toBeNull();
  expect(screen.queryByText('Nuevo / propuesto')).toBeNull();
  expect(screen.queryByText(/Trazabilidad completa/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Aprobar versión definitiva' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Modificar propuesta' }));
  expect(edit).toHaveBeenCalledWith(request);
});
test('planning approves precisely the reviewed revision and refreshes the official activity', async () => {
  const refreshed = jest.fn();
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} onApproved={refreshed} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Aprobar versión definitiva' }));
  await waitFor(() => expect(api.approveItemChange).toHaveBeenCalledWith('plan', 'item', 'request', 3));
  await waitFor(() => expect(refreshed).toHaveBeenCalled());
});
test('approval stays disabled while an activity form is being edited', async () => {
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} editingItemId="item" />);
  expect(await screen.findByRole('button', { name: 'Aprobar versión definitiva' })).toBeDisabled();
});
test('modifying a proposal opens the editable original form inside its own review', async () => {
  function EditorFixture() {
    const [editing, setEditing] = React.useState(false);
    const [value, setValue] = React.useState('Texto nuevo propuesto');
    return <ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} onEdit={() => setEditing(true)}
      editingItemId={editing ? 'item' : null} editor={editing ? <TextField label="Actividad editable" value={value} onChange={event => setValue(event.target.value)} /> : null} />;
  }
  render(<EditorFixture />);
  fireEvent.click(await screen.findByRole('button', { name: 'Modificar propuesta' }));
  const field = screen.getByLabelText('Actividad editable');
  expect(field).not.toBeDisabled();
  fireEvent.change(field, { target: { value: 'Texto nuevo propuesto, ' } });
  expect(field).toHaveValue('Texto nuevo propuesto, ');
  expect(screen.queryByText('Texto anterior oficial')).toBeNull();
  expect(screen.getByRole('button', { name: 'Aprobar versión definitiva' })).toBeDisabled();
});
test('the form does not display approval histories or old values', async () => {
  api.listItemChanges.mockResolvedValue({ data: [{ ...request, status: 'approved', approved_at: '2026-11-30T14:00:00Z' }] });
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} />);
  expect(await screen.findByText('No hay propuestas pendientes.')).toBeTruthy();
  expect(screen.queryByText(/Historial de aprobaciones/)).toBeNull();
  expect(screen.queryByText('Texto anterior oficial')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Aprobar versión definitiva' })).toBeNull();
});
