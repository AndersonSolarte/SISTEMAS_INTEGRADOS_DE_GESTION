import * as XLSX from 'xlsx-js-style';
import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';

const utf8 = (value) => new Uint8Array(strToU8(value));
const NAVY = '1E3D6B';
const color = (value) => value.replace('#', '').toUpperCase();

function styleSheet(ws, rows, columns, headerRow = 4) {
  ws['!cols'] = Array.from({ length: columns }, (_, i) => ({ wch: i === 0 ? 28 : 21 }));
  ws['!rows'] = rows.map((_, i) => ({ hpt: i === 0 ? 46 : i === 1 || i === 2 ? 25 : i === headerRow ? 36 : 26 }));
  rows.forEach((row, r) => Array.from({ length: columns }, (_, c) => {
    const address = XLSX.utils.encode_cell({ r, c });
    const cell = ws[address] || (ws[address] = { t: 's', v: '' });
    const heading = r === 0 || r === headerRow;
    cell.s = {
      font: { name: 'Aptos', sz: r === 0 ? 18 : r < 3 ? 10 : 11, bold: heading || c === 0, color: { rgb: heading ? 'FFFFFF' : r < 3 ? '64748B' : NAVY } },
      fill: { patternType: 'solid', fgColor: { rgb: r === 0 ? NAVY : r === headerRow ? '245A81' : r < 3 ? 'EFF4F9' : r > headerRow && r % 2 ? 'F3F7FB' : 'FFFFFF' } },
      alignment: { vertical: 'center', horizontal: r < 3 || c === 0 ? 'left' : heading ? 'center' : 'right', wrapText: true, indent: 1 },
      border: { bottom: { style: r === 0 ? 'medium' : 'hair', color: { rgb: r === 0 ? '10B7A5' : 'E2E8F0' } } }
    };
    if (typeof cell.v === 'number') cell.z = '#,##0';
  }));
  ws['!merges'] = [0, 1, 2].map((r) => ({ s: { r, c: 0 }, e: { r, c: Math.max(columns - 1, 1) } }));
  const range = XLSX.utils.decode_range(ws['!ref']);
  range.e.c = Math.max(range.e.c, columns - 1);
  ws['!ref'] = XLSX.utils.encode_range(range);
}

function finishSheet(ws, width, endRow) {
  const row = endRow + 2;
  XLSX.utils.sheet_add_aoa(ws, [['UNICESMAG · SIAC | Estadística de Profesores · Datos según los filtros seleccionados']], { origin: { r: row, c: 0 } });
  ws[XLSX.utils.encode_cell({ r: row, c: 0 })].s = { font: { name: 'Aptos', sz: 9, color: { rgb: '64748B' }, italic: true }, alignment: { wrapText: true, vertical: 'center' } };
  ws['!merges'].push({ s: { r: row, c: 0 }, e: { r: row, c: width - 1 } });
  ws['!rows'][row] = { hpt: 28 };
}

function presentationSettings(content, index, visual) {
  const freeze = index === 0 ? '<pane xSplit="1" ySplit="5" topLeftCell="B6" activePane="bottomRight" state="frozen"/>' : '';
  const views = `<sheetViews><sheetView showGridLines="0" zoomScale="85" workbookViewId="0"${visual ? ' tabSelected="1"' : ''}>${freeze}</sheetView></sheetViews>`;
  const settings = '<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;LUNICESMAG · SIAC&amp;RPágina &amp;P de &amp;N</oddFooter></headerFooter>';
  let sheet = content.replace(/<sheetViews>[\s\S]*?<\/sheetViews>/, '')
    .replace(/<sheetPr[\s\S]*?<\/sheetPr>/, '')
    .replace(/(<worksheet\b[^>]*>)/, `$1<sheetPr><tabColor rgb="${visual ? '10B7A5' : NAVY}"/><pageSetUpPr fitToPage="1"/></sheetPr>`);
  // Excel exige el orden de CT_Worksheet; otros lectores aceptan XML fuera de orden.
  sheet = sheet.replace(/(<dimension\b[^>]*\/>)/, `$1${views}`);
  return sheet.replace(/(?=<(?:rowBreaks|colBreaks|customProperties|cellWatches|ignoredErrors|smartTags|drawing|legacyDrawing|picture|oleObjects|controls|webPublishItems|tableParts|extLst)\b|<\/worksheet>)/, settings);
}

export function buildHistoricoWorkbook({ title, rows, series, columns, programa }) {
  if (!rows.length) throw new Error('No hay períodos para exportar');
  const wb = XLSX.utils.book_new();
  const context = [title, `Programa: ${programa || 'Institucional (Todos)'}`, `Períodos: ${rows[0].periodo} — ${rows[rows.length - 1].periodo}`];
  const table = [...context.map((v) => [v]), [], columns.map((c) => c.label), ...rows.map((r) => columns.map((c) => c.value ? c.value(r) : r[c.key]))];
  const ws = XLSX.utils.aoa_to_sheet(table);
  styleSheet(ws, table, columns.length);
  columns.forEach((c, ci) => rows.forEach((r, ri) => {
    const cell = ws[XLSX.utils.encode_cell({ r: ri + 5, c: ci })];
    if (c.percent) cell.z = '0.0%';
    const s = series.find((entry) => entry.key === c.key);
    if (s) cell.s.font.color.rgb = color(s.color);
    if (ri === rows.length - 1) {
      cell.s.fill.fgColor.rgb = 'E5F3F1';
      cell.s.font.bold = true;
      cell.s.border.top = { style: 'thin', color: { rgb: '10B7A5' } };
    }
  }));
  ws['!autofilter'] = { ref: `A5:${XLSX.utils.encode_col(columns.length - 1)}${rows.length + 5}` };
  finishSheet(ws, columns.length, rows.length + 4);
  XLSX.utils.book_append_sheet(wb, ws, 'Datos');
  const files = unzipSync(new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })));
  files['xl/worksheets/sheet1.xml'] = utf8(presentationSettings(strFromU8(files['xl/worksheets/sheet1.xml']), 0, false));
  return zipSync(files);
}

function saveWorkbook(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.replace(/[<>:"/\\|?*]/g, '_');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadHistoricoExcel(options) {
  saveWorkbook(buildHistoricoWorkbook(options), `${options.title}_${options.rows[0].periodo}_${options.rows[options.rows.length - 1].periodo}.xlsx`);
}

export function buildHistoricoConsolidado(workbook, programa) {
  const result = XLSX.utils.book_new();
  workbook.SheetNames.forEach((name) => {
    const values = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1 });
    const headers = values[0];
    if (!headers?.length) return;
    const data = values.slice(1);
    const rows = [[`UNICESMAG | ${name}`], [`Programa: ${programa || 'Institucional (Todos)'}`], [`Períodos: ${data[0]?.[0] || ''} — ${data[data.length - 1]?.[0] || ''}`], [], headers, ...data];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    styleSheet(ws, rows, headers.length);
    data.forEach((row, r) => row.forEach((value, c) => {
      const cell = ws[XLSX.utils.encode_cell({ r: r + 5, c })];
      if (typeof value === 'string' && /^-?\d+(\.\d+)?%$/.test(value)) {
        cell.t = 'n'; cell.v = Number(value.replace('%', '')) / 100; cell.z = '0.0%';
      }
      if (r === data.length - 1) { cell.s.fill.fgColor.rgb = 'E5F3F1'; cell.s.font.bold = true; }
    }));
    ws['!autofilter'] = { ref: `A5:${XLSX.utils.encode_col(headers.length - 1)}${data.length + 5}` };
    finishSheet(ws, headers.length, data.length + 4);
    XLSX.utils.book_append_sheet(result, ws, name);
  });
  const files = unzipSync(new Uint8Array(XLSX.write(result, { type: 'array', bookType: 'xlsx' })));
  result.SheetNames.forEach((_, i) => {
    const path = `xl/worksheets/sheet${i + 1}.xml`;
    files[path] = utf8(presentationSettings(strFromU8(files[path]), 0, false));
  });
  return zipSync(files);
}

export function downloadHistoricoConsolidado(workbook, filename, programa) {
  saveWorkbook(buildHistoricoConsolidado(workbook, programa), filename);
}
