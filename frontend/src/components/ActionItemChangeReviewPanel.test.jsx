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

test('planning lists pending activities without a separate comparison list', async () => {
  api.listItemChanges.mockResolvedValue({ data: [request, { ...request, id: 'second', action_item_id: 'other', base_snapshot: { code: '2026-R74-002' }, changes: [{ key: 'target', label: 'Meta', before: '10', after: '20' }] }] });
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} />);
  expect(await screen.findByText('2 pendientes')).toBeTruthy();
  expect(screen.queryByText('Texto anterior oficial')).toBeNull();
  expect(screen.queryByText('Texto nuevo propuesto')).toBeNull();
  expect(screen.queryByText('Anterior')).toBeNull();
  expect(screen.getAllByRole('button', { name: 'Modificar propuesta' })).toHaveLength(2);
  expect(screen.queryByText(/Trazabilidad completa/)).toBeNull();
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
  const loaded = jest.fn();
  const { container } = render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} onRequestsChange={loaded} />);
  await waitFor(() => expect(loaded).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
  expect(screen.queryByText(/Historial de aprobaciones/)).toBeNull();
  expect(screen.queryByText('Texto anterior oficial')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Aprobar versión definitiva' })).toBeNull();
});

test('empty review panel stays hidden and appears when a pending proposal arrives', async () => {
  api.listItemChanges.mockResolvedValueOnce({ data: [] });
  const loaded = jest.fn();
  const props = { planId: 'plan', user: { role: 'planeacion_efectividad' }, onRequestsChange: loaded };
  const { container, rerender } = render(<ActionItemChangeReviewPanel {...props} refreshKey={1} />);
  await waitFor(() => expect(loaded).toHaveBeenCalledWith([]));
  expect(container).toBeEmptyDOMElement();
  rerender(<ActionItemChangeReviewPanel {...props} refreshKey={2} />);
  expect(await screen.findByText('1 pendientes')).toBeTruthy();
});

test('a failed request can be retried without changing or approving activities', async () => {
  api.listItemChanges.mockRejectedValueOnce(new Error('Network Error'));
  render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'planeacion_efectividad' }} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByText('1 pendientes')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(api.approveItemChange).not.toHaveBeenCalled();
});

test('a different plan never displays pending reviews retained from the previous plan', async () => {
  const { rerender } = render(<ActionItemChangeReviewPanel planId="plan" user={{ role: 'administrador' }} />);
  await screen.findByText('1 pendientes');
  api.listItemChanges.mockImplementationOnce(() => new Promise(() => {}));
  rerender(<ActionItemChangeReviewPanel planId="other-plan" user={{ role: 'administrador' }} />);
  expect(screen.queryByText('1 pendientes')).toBeNull();
});
