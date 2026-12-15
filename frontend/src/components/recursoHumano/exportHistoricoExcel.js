import * as XLSX from 'xlsx-js-style';
import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';

const utf8 = (value) => new Uint8Array(strToU8(value));
const NAVY = '1E3D6B';
const xml = (value) => String(value).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const color = (value) => value.replace('#', '').toUpperCase();
const relNS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const chartNS = 'http://schemas.openxmlformats.org/drawingml/2006/chart';
const drawingNS = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const mainNS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const officeRelNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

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

function chartXml({ rows, series, title, type, columns, dataOffset = 0 }) {
  const tag = type === 'lines' ? 'lineChart' : type === 'area' || type === 'tracks' ? 'areaChart' : 'barChart';
  const stacked = type === 'stacked';
  const seriesXml = series.map((s, i) => {
    const col = XLSX.utils.encode_col(columns.indexOf(s.key));
    const points = rows.map((r, idx) => `<c:pt idx="${idx}"><c:v>${Number(r[s.key]) || 0}</c:v></c:pt>`).join('');
    const cats = rows.map((r, idx) => `<c:pt idx="${idx}"><c:v>${xml(r.periodo)}</c:v></c:pt>`).join('');
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${xml(s.label)}</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="${color(s.color)}"/></a:solidFill><a:ln w="28575"><a:solidFill><a:srgbClr val="${color(s.color)}"/></a:solidFill></a:ln></c:spPr>${tag === 'lineChart' ? '<c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>' : ''}<c:cat><c:strRef><c:f>'Datos'!$A$${6 + dataOffset}:$A$${rows.length + 5 + dataOffset}</c:f><c:strCache><c:ptCount val="${rows.length}"/>${cats}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>'Datos'!$${col}$${6 + dataOffset}:$${col}$${rows.length + 5 + dataOffset}</c:f><c:numCache><c:formatCode>#,##0</c:formatCode><c:ptCount val="${rows.length}"/>${points}</c:numCache></c:numRef></c:val></c:ser>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="${chartNS}" xmlns:a="${mainNS}"><c:lang val="es-CO"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="es-CO" sz="1500" b="1"/><a:t>${xml(title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:${tag}>${tag === 'barChart' ? '<c:barDir val="col"/>' : ''}<c:grouping val="${stacked ? 'stacked' : tag === 'barChart' ? 'clustered' : 'standard'}"/>${seriesXml}<c:dLbls><c:showLegendKey val="0"/><c:showVal val="${rows.length * series.length <= 80 ? 1 : 0}"/><c:showCatName val="0"/><c:showSerName val="0"/></c:dLbls>${tag === 'barChart' ? `<c:gapWidth val="75"/><c:overlap val="${stacked ? 100 : 0}"/>` : ''}<c:axId val="100"/><c:axId val="200"/></c:${tag}><c:catAx><c:axId val="100"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="b"/><c:tickLblPos val="nextTo"/><c:crossAx val="200"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:tickLblSkip val="1"/></c:catAx><c:valAx><c:axId val="200"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:tickLblPos val="nextTo"/><c:crossAx val="100"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:legend><c:legendPos val="t"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1100"><a:solidFill><a:srgbClr val="475569"/></a:solidFill><a:latin typeface="Aptos"/></a:defRPr></a:pPr><a:endParaRPr lang="es-CO"/></a:p></c:txPr></c:chartSpace>`;
}

// Gráficos nativos de Office Open XML: editables y vinculados a las celdas de Datos.
export function buildHistoricoWorkbook({ title, rows, series, columns, viewMode, chartType, programa }) {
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
  const graphical = viewMode !== 'table';
  const cellVisual = chartType === 'infographic' || chartType === 'kanban';
  if (graphical) {
    const layout = [...context.map((v) => [v]), [], ['INDICADOR', ...rows.map((r) => r.periodo), 'ACTUAL', 'VARIACIÓN ACUM.'], ...series.map((s) => {
      const first = Number(rows[0][s.key] || 0);
      const latest = Number(rows[rows.length - 1][s.key] || 0);
      const diff = latest - first;
      return [s.label, ...rows.map((r) => r[s.key]), latest, `${diff > 0 ? '+' : ''}${diff} (${first ? ((diff / first) * 100).toFixed(1) : '0.0'}%)`];
    })];
    const visual = XLSX.utils.aoa_to_sheet(cellVisual ? layout : context.map((v) => [v]));
    styleSheet(visual, cellVisual ? layout : context.map((v) => [v]), cellVisual ? rows.length + 3 : 12);
    if (!cellVisual) {
      visual['!cols'] = Array.from({ length: 12 }, () => ({ wch: 12 }));
      visual['!rows'] = Array.from({ length: 6 + (chartType === 'tracks' ? series.length : 1) * 26 }, (_, i) => ({ hpt: i === 0 ? 46 : 23 }));
      finishSheet(visual, 12, 4 + (chartType === 'tracks' ? series.length : 1) * 26);
    } else {
      visual['!cols'] = [{ wch: 30 }, ...Array.from({ length: rows.length }, () => ({ wch: 14 })), { wch: 17 }, { wch: 26 }];
      finishSheet(visual, rows.length + 3, series.length + 4);
    }
    if (cellVisual) series.forEach((s, i) => layout[i + 5].forEach((_, j) => {
      visual[XLSX.utils.encode_cell({ r: i + 5, c: j })].s.fill.fgColor.rgb = color(s.bg || '#f1f5f9');
      visual[XLSX.utils.encode_cell({ r: i + 5, c: j })].s.font.color.rgb = color(s.color);
    }));
    if (chartType === 'kanban') {
      const cards = [...context.map((v) => [v]), []];
      series.forEach((s) => {
        const values = rows.map((r) => Number(r[s.key] || 0));
        const current = values[values.length - 1];
        const previous = values.length > 1 ? values[values.length - 2] : 0;
        cards.push([s.label, ''], ['Docentes en ' + rows[rows.length - 1].periodo, current],
          ['Variación previa', current - previous], ['Variación %', previous ? (current - previous) / previous : 0],
          ['Pico Histórico (Máx)', Math.max(...values)], ['Mínimo Registrado', Math.min(...values.filter((v) => v > 0), current)],
          ['Promedio Multianual', Math.round(values.reduce((a, b) => a + b, 0) / values.length)], ['', '']);
      });
      const cardSheet = XLSX.utils.aoa_to_sheet(cards);
      styleSheet(cardSheet, cards, 2);
      cardSheet['!cols'] = [{ wch: 35 }, { wch: 25 }];
      series.forEach((s, i) => {
        const top = 4 + i * 8;
        for (let r = top; r < top + 7; r += 1) for (let c = 0; c < 2; c += 1) {
          const cell = cardSheet[XLSX.utils.encode_cell({ r, c })];
          cell.s.fill.fgColor.rgb = color(s.bg || '#f1f5f9');
          cell.s.font.color.rgb = color(s.color);
          cell.s.font.bold = r === top || r === top + 1;
        }
        cardSheet[XLSX.utils.encode_cell({ r: top + 3, c: 1 })].z = '0.0%';
        cardSheet[XLSX.utils.encode_cell({ r: top, c: 0 })].s.font = { name: 'Aptos', sz: 14, bold: true, color: { rgb: 'FFFFFF' } };
        for (let c = 0; c < 2; c += 1) cardSheet[XLSX.utils.encode_cell({ r: top, c })].s.fill.fgColor.rgb = color(s.color);
        cardSheet['!merges'].push({ s: { r: top, c: 0 }, e: { r: top, c: 1 } });
        cardSheet[XLSX.utils.encode_cell({ r: top + 1, c: 1 })].s.font.sz = 24;
        cardSheet['!rows'][top] = { hpt: 34 };
        cardSheet['!rows'][top + 1] = { hpt: 42 };
      });
      finishSheet(cardSheet, 2, cards.length);
      XLSX.utils.book_append_sheet(wb, cardSheet, 'Visualización');
    } else {
      XLSX.utils.book_append_sheet(wb, visual, 'Visualización');
    }
  }
  let dataOffset = 0;
  if (graphical) {
    const visual = wb.Sheets[wb.SheetNames[1]];
    const groups = chartType === 'tracks' ? series.length : 1;
    const tableHeader = cellVisual
      ? (chartType === 'kanban' ? 4 + series.length * 8 + 3 : series.length + 9)
      : 4 + groups * 26 + 3;
    dataOffset = tableHeader - 4;
    // Retirar el pie de la visualización; se conserva un único pie al final del informe.
    Object.keys(visual).filter((key) => !key.startsWith('!')).forEach((key) => {
      if (String(visual[key].v).startsWith('UNICESMAG · SIAC |')) delete visual[key];
    });
    visual['!merges'] = visual['!merges'].filter((merge) => merge.s.r < tableHeader - 2);
    Object.keys(ws).filter((key) => !key.startsWith('!')).forEach((key) => {
      const position = XLSX.utils.decode_cell(key);
      if (position.r < 4) return;
      visual[XLSX.utils.encode_cell({ r: position.r + dataOffset, c: position.c })] = ws[key];
    });
    ws['!rows'].forEach((row, index) => {
      if (index >= 4) visual['!rows'][index + dataOffset] = row;
    });
    ws['!merges'].filter((merge) => merge.s.r >= 4).forEach((merge) => {
      visual['!merges'].push({ s: { r: merge.s.r + dataOffset, c: merge.s.c }, e: { r: merge.e.r + dataOffset, c: merge.e.c } });
    });
    const end = XLSX.utils.decode_range(ws['!ref']).e;
    const visualEnd = XLSX.utils.decode_range(visual['!ref']).e;
    visual['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: end.r + dataOffset, c: Math.max(end.c, visualEnd.c) } });
    visual['!autofilter'] = { ref: `A${tableHeader + 1}:${XLSX.utils.encode_col(columns.length - 1)}${rows.length + tableHeader + 1}` };
    columns.forEach((_, i) => { visual['!cols'][i] = ws['!cols'][i]; });
    wb.SheetNames = ['Datos'];
    wb.Sheets = { Datos: visual };
  }
  const files = unzipSync(new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })));
  wb.SheetNames.forEach((_, index) => {
    const path = `xl/worksheets/sheet${index + 1}.xml`;
    // La tabla está debajo de los gráficos: no congelar toda la zona superior.
    files[path] = utf8(presentationSettings(strFromU8(files[path]), graphical ? 1 : index, graphical));
  });
  if (graphical && !cellVisual) {
    const groups = chartType === 'tracks' ? series.map((s) => [s]) : [series];
    let anchors = '';
    const relationships = [];
    groups.forEach((group, i) => {
      const id = i + 1;
      files[`xl/charts/chart${id}.xml`] = utf8(chartXml({ rows, series: group, title: chartType === 'tracks' ? group[0].label : title, type: chartType, columns: columns.map((c) => c.key), dataOffset }));
      const top = 4 + i * 26;
      anchors += `<xdr:twoCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${top}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>12</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${top + 24}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${id}" name="Gráfico ${id}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${chartNS}"><c:chart xmlns:c="${chartNS}" xmlns:r="${officeRelNS}" r:id="rId${id}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
      relationships.push(`<Relationship Id="rId${id}" Type="${officeRelNS}/chart" Target="../charts/chart${id}.xml"/>`);
    });
    files['xl/drawings/drawing1.xml'] = utf8(`<xdr:wsDr xmlns:xdr="${drawingNS}" xmlns:a="${mainNS}">${anchors}</xdr:wsDr>`);
    files['xl/drawings/_rels/drawing1.xml.rels'] = utf8(`<Relationships xmlns="${relNS}">${relationships.join('')}</Relationships>`);
    files['xl/worksheets/_rels/sheet1.xml.rels'] = utf8(`<Relationships xmlns="${relNS}"><Relationship Id="rIdChart" Type="${officeRelNS}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`);
    files['xl/worksheets/sheet1.xml'] = utf8(strFromU8(files['xl/worksheets/sheet1.xml']).replace('</worksheet>', `<drawing xmlns:r="${officeRelNS}" r:id="rIdChart"/></worksheet>`));
    const overrides = groups.map((_, i) => `<Override PartName="/xl/charts/chart${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('');
    files['[Content_Types].xml'] = utf8(strFromU8(files['[Content_Types].xml']).replace('</Types>', `<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>${overrides}</Types>`));
  }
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
