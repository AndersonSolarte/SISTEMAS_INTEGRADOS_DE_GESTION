import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import RecursoHumanoHistoricoTab from './RecursoHumanoHistoricoTab';
import { downloadHistoricoExcel } from './exportHistoricoExcel';

jest.mock('./exportHistoricoExcel', () => ({ downloadHistoricoExcel: jest.fn() }));
jest.mock('notistack', () => ({ useSnackbar: () => ({ enqueueSnackbar: jest.fn() }) }));
jest.mock('recharts', () => ({ ...jest.requireActual('recharts'), ResponsiveContainer: () => null }));

const row = (anio, periodo, programa = 'Derecho') => ({ anio, periodo, programa, total_docentes: 10 });
const initial = [row(2021, 'IP'), row(2025, 'IIP'), row(2026, 'IIP')];

beforeEach(() => jest.clearAllMocks());

test('incorpora nuevos años automáticamente y exporta cada bloque con esos períodos', () => {
  const { rerender } = render(<RecursoHumanoHistoricoTab docenteRows={initial} />);
  expect(screen.getAllByRole('button', { name: 'Exportar Excel' })).toHaveLength(5);
  rerender(<RecursoHumanoHistoricoTab docenteRows={[...initial, row(2027, 'IP')]} />);
  fireEvent.click(screen.getAllByRole('button', { name: 'Exportar Excel' })[0]);
  expect(downloadHistoricoExcel.mock.calls[0][0].rows.map((r) => r.periodo)).toEqual(['2021 IP', '2025 IIP', '2026 IIP', '2027 IP']);
});

test('respeta el rango manual y el programa aunque aparezcan años posteriores', () => {
  const { rerender } = render(<RecursoHumanoHistoricoTab docenteRows={initial} />);
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Hasta Período' }));
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: '2025 IIP' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Desde Período' }));
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: '2025 IIP' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Programa Académico' }));
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Derecho' }));
  rerender(<RecursoHumanoHistoricoTab docenteRows={[...initial, row(2025, 'IIP', 'Psicología'), row(2027, 'IP')]} />);
  fireEvent.click(screen.getAllByRole('button', { name: 'Exportar Excel' })[0]);
  const exported = downloadHistoricoExcel.mock.calls[0][0];
  expect(exported.rows).toHaveLength(1);
  expect(exported.rows[0]).toMatchObject({ periodo: '2025 IIP', total: 10 });
  expect(exported.programa).toBe('Derecho');
});
