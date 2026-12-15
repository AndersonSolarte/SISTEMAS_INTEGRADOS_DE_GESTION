import * as XLSX from 'xlsx-js-style';
import { strFromU8, unzipSync } from 'fflate';
import { buildHistoricoWorkbook, buildHistoricoConsolidado } from './exportHistoricoExcel';

const options = {
  title: 'Profesores & formación', programa: 'Derecho',
  rows: [{ periodo: '2021 IP', total: 12 }, { periodo: '2026 IIP', total: 30 }, { periodo: '2027 IP', total: 40 }],
  series: [{ key: 'total', label: 'Total Docentes', color: '#1e3d6b', bg: '#f1f5f9' }],
  columns: [{ key: 'periodo', label: 'Período' }, { key: 'total', label: 'Total Docentes' }],
  viewMode: 'chart', chartType: 'bars'
};

test.each(['bars', 'lines', 'area', 'stacked', 'tracks', 'infographic', 'kanban'])('exporta solo tablas aunque la vista sea %s', (chartType) => {
  const bytes = buildHistoricoWorkbook({ ...options, chartType });
  const files = unzipSync(bytes);
  expect(Object.keys(files).some((name) => /xl\/(charts|drawings)\//.test(name))).toBe(false);
  const book = XLSX.read(bytes, { type: 'array' });
  expect(book.SheetNames).toEqual(['Datos']);
  expect(book.Sheets.Datos.A8.v).toBe('2027 IP');
  expect(book.Sheets.Datos.B8.v).toBe(40);
  expect(book.Sheets.Datos.A2.v).toContain('Derecho');
});

test('incluye exclusivamente los datos del rango recibido', () => {
  const bytes = buildHistoricoWorkbook({ ...options, rows: options.rows.slice(0, 2) });
  const book = XLSX.read(bytes, { type: 'array' });
  expect(book.Sheets.Datos.A7.v).toBe('2026 IIP');
  expect(book.Sheets.Datos.A8).toBeUndefined();
});

test('rechaza exportar un filtro sin resultados', () => {
  expect(() => buildHistoricoWorkbook({ ...options, rows: [] })).toThrow('No hay períodos');
});

test('oculta la cuadrícula, fija encabezados y prepara impresión horizontal', () => {
  const files = unzipSync(buildHistoricoWorkbook(options));
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
  expect(sheet).toContain('showGridLines="0"');
  expect(sheet).toContain('ySplit="5"');
  expect(sheet).toContain('orientation="landscape"');
  expect(XLSX.read(buildHistoricoWorkbook(options), { type: 'array' }).SheetNames).toEqual(['Datos']);
});

test.each(['bars', 'lines', 'area', 'tracks', 'kanban', 'infographic', 'table'])('respeta el orden XML de Excel en %s para evitar reparar una hoja vacía', (type) => {
  const files = unzipSync(buildHistoricoWorkbook({ ...options, chartType: type, viewMode: type === 'table' ? 'table' : 'both' }));
  const document = new DOMParser().parseFromString(strFromU8(files['xl/worksheets/sheet1.xml']), 'application/xml');
  expect(document.querySelector('parsererror')).toBeNull();
  const children = Array.from(document.documentElement.children, (el) => el.localName);
  const order = ['sheetPr', 'dimension', 'sheetViews', 'cols', 'sheetData', 'autoFilter', 'mergeCells', 'pageMargins', 'pageSetup', 'headerFooter', 'ignoredErrors', 'drawing'];
  const positions = children.map((name) => order.indexOf(name));
  expect(positions.every((p) => p >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
  expect(new Set(children).size).toBe(children.length);
  expect(document.querySelectorAll('sheetData c').length).toBeGreaterThan(0);
});

test('aplica el diseño al consolidado y conserva porcentajes numéricos', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Período', 'Total', '%'], ['2026 IIP', 25, '80.0%']]), 'Docentes');
  const bytes = buildHistoricoConsolidado(wb, 'Derecho');
  const book = XLSX.read(bytes, { type: 'array', cellNF: true });
  expect(book.Sheets.Docentes.B6.v).toBe(25);
  expect(book.Sheets.Docentes.C6.v).toBe(0.8);
  expect(book.Sheets.Docentes.C6.z).toBe('0.0%');
  expect(strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml'])).toContain('ySplit="5"');
});

test('conserva valores y porcentajes en celdas editables', () => {
  const bytes = buildHistoricoWorkbook({
    ...options, chartType: 'tracks', viewMode: 'both',
    rows: [{ periodo: '2026 IIP', tc: 20, pctTc: 0.8, mt: 5 }],
    series: [{ key: 'tc', label: 'Tiempo Completo', color: '#8b1e24' }, { key: 'mt', label: 'Medio Tiempo', color: '#475569' }],
    columns: [{ key: 'periodo', label: 'Período' }, { key: 'tc', label: 'TC' }, { key: 'pctTc', label: '% TC', percent: true }, { key: 'mt', label: 'MT' }]
  });
  const files = unzipSync(bytes);
  expect(files['xl/charts/chart1.xml']).toBeUndefined();
  const book = XLSX.read(bytes, { type: 'array', cellNF: true });
  expect(book.Sheets.Datos.C6.v).toBe(0.8);
  expect(book.Sheets.Datos.C6.z).toBe('0.0%');
});
