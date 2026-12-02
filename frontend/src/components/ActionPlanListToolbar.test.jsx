import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ActionPlanListToolbar from './ActionPlanListToolbar';

const props = { query: '', onQuery: jest.fn(), status: 'all', onStatus: jest.fn(), view: 'cards', onView: jest.fn(),
  count: 3, total: 3, year: 2027, options: [{ value: 'all', label: 'Todos los estados', count: 3 },
    { value: 'pending_feedback', label: 'Retroalimentación pendiente', count: 1 }, { value: 'active', label: 'En ejecución', count: 2 }] };
beforeEach(() => jest.clearAllMocks());

test('quick filters and view controls call separate actions', () => {
  render(<ActionPlanListToolbar {...props} />);
  fireEvent.click(screen.getByText('Retroalimentación pendiente · 1'));
  expect(props.onStatus).toHaveBeenCalledWith('pending_feedback');
  fireEvent.click(screen.getByRole('button', { name: 'Tabla' }));
  expect(props.onView).toHaveBeenCalledWith('table');
  fireEvent.change(screen.getByLabelText('Buscar plan o responsable'), { target: { value: 'sistemas' } });
  expect(props.onQuery).toHaveBeenCalledWith('sistemas');
});

test('clear resets status and search and keeps the selected view', () => {
  render(<ActionPlanListToolbar {...props} query="sistemas" status="pending_feedback" count={1} />);
  fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
  expect(props.onStatus).toHaveBeenCalledWith('all');
  expect(props.onQuery).toHaveBeenCalledWith('');
  expect(props.onView).not.toHaveBeenCalled();
  expect(screen.getByText('Vigencia 2027 · 1 de 3 dependencias')).toBeTruthy();
});

test('workflow status can be selected from the dropdown', () => {
  const layout = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, top: 0, left: 0, width: 300, height: 40, right: 300, bottom: 40 });
  try {
    render(<ActionPlanListToolbar {...props} />);
    fireEvent.mouseDown(screen.getByLabelText('Estado del plan'));
    fireEvent.click(screen.getByRole('option', { name: 'En ejecución (2)' }));
    expect(props.onStatus).toHaveBeenCalledWith('active');
  } finally { layout.mockRestore(); }
});
