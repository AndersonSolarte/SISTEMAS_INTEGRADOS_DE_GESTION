import XLSXStyle from 'xlsx-js-style';
import { formatAcademicPeriod, getFacultyExcelPalette } from './matriculadosTableExcelExport';

const NUMBER_FORMATTER = new Intl.NumberFormat('es-CO');

const NUM_FMT_INT = '#,##0';
const NUM_FMT_PERIOD = '#,##0;-#,##0;"-"';
const NUM_FMT_AVG = '#,##0.0';
const NUM_FMT_PCT = '0.0%';
const NUM_FMT_DELTA = '+0.0%;-0.0%;"0.0%"';

const NAVY_PRIMARY = '0F2F57';
const NAVY_SECONDARY = '153E69';
const INSCRITOS_HEADER = '1D4ED8';
const INSCRITOS_SUBHEADER = '1E40AF';
const INSCRITOS_TEXT = '1E40AF';
const INSCRITOS_TINT = 'EFF6FF';
const ADMITIDOS_HEADER = 'B91C1C';
const ADMITIDOS_SUBHEADER = '991B1B';
const ADMITIDOS_TEXT = '991B1B';
const ADMITIDOS_TINT = 'FEF2F2';
const PRIMER_CURSO_HEADER = '334155';
const PRIMER_CURSO_SUBHEADER = '1E293B';
const PRIMER_CURSO_TEXT = '334155';
const PRIMER_CURSO_TINT = 'F1F5F9';

const THIN_GRID_COLOR = 'E2E8F0';
const HEADER_BORDER_COLOR = 'FFFFFF';
const BLUE_ACCENT = '2563EB';
const SKY_ACCENT = '38BDF8';

const solidFill = (rgb) => ({ patternType: 'solid', fgColor: { rgb } });

const uniformBorder = (color, style = 'thin') => ({
  top: { style, color: { rgb: color } },
  bottom: { style, color: { rgb: color } },
  left: { style, color: { rgb: color } },
  right: { style, color: { rgb: color } }
});

const makeCell = (value, style, { formula = null, numFmt = null } = {}) => {
  if (formula) {
    const cell = {
      t: 'n',
      v: Number.isFinite(Number(value)) ? Number(value) : 0,
      f: formula,
      s: numFmt ? { ...style, numFmt } : style
    };
    if (numFmt) cell.z = numFmt;
    return cell;
  }

  if (typeof value === 'number') {
    const cell = {
      t: 'n',
      v: Number.isFinite(value) ? value : 0,
      s: numFmt ? { ...style, numFmt } : style
    };
    if (numFmt) cell.z = numFmt;
    return cell;
  }

  return {
    t: 's',
    v: value == null ? '' : String(value),
    s: style
  };
};

const makeMergedBannerRow = (text, colCount, style) => {
  const row = [makeCell(text, style)];
  for (let c = 1; c < colCount; c += 1) {
    row.push(makeCell('', style));
  }
  return row;
};

const sanitizeFilterValues = (values) => (Array.isArray(values)
  ? values.map((v) => String(v || '').trim()).filter((v) => v && v !== '__NONE__')
  : []);

const slugify = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^_+|_+$/g, '');

const buildHeaderStyle = ({
  fillRgb = NAVY_PRIMARY,
  bottomBorderRgb = SKY_ACCENT,
  align = 'center',
  fontSize = 10
} = {}) => ({
  font: { name: 'Calibri', sz: fontSize, bold: true, color: { rgb: 'FFFFFF' } },
  fill: solidFill(fillRgb),
  alignment: {
    horizontal: align,
    vertical: 'center',
    wrapText: true
  },
  border: {
    top: { style: 'thin', color: { rgb: fillRgb } },
    bottom: { style: 'medium', color: { rgb: bottomBorderRgb } },
    left: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } },
    right: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } }
  }
});

const buildTotalCellStyle = ({
  align = 'right',
  fillRgb = 'DBEAFE',
  textRgb = NAVY_PRIMARY,
  isFirst = false,
  isLast = false,
  fontSize = 10.5
} = {}) => ({
  font: { name: 'Calibri', sz: fontSize, bold: true, color: { rgb: textRgb } },
  fill: solidFill(fillRgb),
  alignment: {
    horizontal: align,
    vertical: 'center',
    ...(isFirst ? { indent: 1 } : {})
  },
  border: {
    top: { style: 'medium', color: { rgb: NAVY_SECONDARY } },
    bottom: { style: 'double', color: { rgb: NAVY_SECONDARY } },
    left: { style: 'thin', color: { rgb: isFirst ? NAVY_SECONDARY : '93C5FD' } },
    right: { style: 'thin', color: { rgb: isLast ? NAVY_SECONDARY : '93C5FD' } }
  }
});

const buildAverageCellStyle = ({
  align = 'right',
  fillRgb = 'EEF4FC',
  isFirst = false,
  isLast = false
} = {}) => ({
  font: { name: 'Calibri', sz: 9.5, bold: true, italic: true, color: { rgb: '1E3A5F' } },
  fill: solidFill(fillRgb),
  alignment: {
    horizontal: align,
    vertical: 'center',
    ...(isFirst ? { indent: 1 } : {})
  },
  border: {
    top: { style: 'thin', color: { rgb: '93C5FD' } },
    bottom: { style: 'thin', color: { rgb: '93C5FD' } },
    left: { style: 'thin', color: { rgb: isFirst ? NAVY_SECONDARY : 'CBD5E1' } },
    right: { style: 'thin', color: { rgb: isLast ? NAVY_SECONDARY : 'CBD5E1' } }
  }
});

const buildBannerRows = ({ subtitle, metadataLine, kpiLine, colCount }) => {
  const titleStyle = {
    font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
    fill: solidFill(NAVY_PRIMARY),
    alignment: { horizontal: 'left', vertical: 'center', indent: 1 }
  };

  const subtitleStyle = {
    font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
    fill: solidFill(NAVY_SECONDARY),
    alignment: { horizontal: 'left', vertical: 'center', indent: 1 }
  };

  const metaStyle = {
    font: { name: 'Calibri', sz: 9.5, italic: true, color: { rgb: '1E3A5F' } },
    fill: solidFill('EEF4FC'),
    alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
    border: {
      bottom: { style: 'thin', color: { rgb: 'CBD5E1' } }
    }
  };

  const kpiStyle = {
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: NAVY_PRIMARY } },
    fill: solidFill('E0F2FE'),
    alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
    border: uniformBorder('93C5FD', 'thin')
  };

  return [
    makeMergedBannerRow('UNIVERSIDAD CESMAG — SISTEMA INTEGRADO DE GESTIÓN (SIAC)', colCount, titleStyle),
    makeMergedBannerRow(subtitle, colCount, subtitleStyle),
    makeMergedBannerRow(metadataLine, colCount, metaStyle),
    makeMergedBannerRow(kpiLine, colCount, kpiStyle),
    []
  ];
};

const buildBannerMerges = (lastColIdx) => [
  { s: { r: 0, c: 0 }, e: { r: 0, c: lastColIdx } },
  { s: { r: 1, c: 0 }, e: { r: 1, c: lastColIdx } },
  { s: { r: 2, c: 0 }, e: { r: 2, c: lastColIdx } },
  { s: { r: 3, c: 0 }, e: { r: 3, c: lastColIdx } }
];

const BANNER_ROW_HEIGHTS = [
  { hpt: 30 },
  { hpt: 22 },
  { hpt: 20 },
  { hpt: 22 },
  { hpt: 8 }
];

/**
 * Resolves whether the current dashboard filters represent a single program,
 * a custom subset of programs, or the full institutional scope.
 */
export const resolveFlujoExportScope = ({
  filters = {},
  catalogCounts = {},
  programSummaries = []
} = {}) => {
  const selectedProgs = sanitizeFilterValues(filters.programas);
  const selectedAnios = sanitizeFilterValues(filters.anios);
  const selectedPeriodos = sanitizeFilterValues(filters.periodos);

  const totalCatalogProgs = Number(catalogCounts.programas || 0);
  const totalCatalogAnios = Number(catalogCounts.anios || 0);
  const totalCatalogPeriodos = Number(catalogCounts.periodos || 0);

  const isInstitutional = selectedProgs.length === 0
    || (totalCatalogProgs > 0 && selectedProgs.length >= totalCatalogProgs);

  let scope = 'institucional';
  if (!isInstitutional) {
    scope = selectedProgs.length === 1 ? 'programa' : 'programas';
  }

  const allAnios = selectedAnios.length === 0
    || (totalCatalogAnios > 0 && selectedAnios.length >= totalCatalogAnios);
  const allPeriodos = selectedPeriodos.length === 0
    || (totalCatalogPeriodos > 0 && selectedPeriodos.length >= totalCatalogPeriodos);

  const aniosText = allAnios ? 'Todos' : selectedAnios.join(', ');
  const periodosText = allPeriodos
    ? 'Todos'
    : selectedPeriodos.map(formatAcademicPeriod).join(', ');
  const programasText = isInstitutional
    ? 'Todos'
    : (selectedProgs.length <= 4
      ? selectedProgs.join(', ')
      : `${selectedProgs.slice(0, 3).join(', ')} (+${selectedProgs.length - 3} más)`);

  const firstSummary = Array.isArray(programSummaries) && programSummaries.length === 1
    ? programSummaries[0]
    : (Array.isArray(programSummaries) ? programSummaries[0] : null);

  const programName = scope === 'programa'
    ? String(firstSummary?.programa || selectedProgs[0] || '').trim()
    : '';
  const programFaculty = scope === 'programa'
    ? String(firstSummary?.facultad || '').trim()
    : '';
  const programLevel = scope === 'programa'
    ? String(firstSummary?.nivel || '').trim()
    : '';

  return {
    scope,
    isInstitutional,
    programName,
    programFaculty,
    programLevel,
    selectedProgs,
    selectedAnios,
    selectedPeriodos,
    allAnios,
    allPeriodos,
    aniosText,
    periodosText,
    programasText
  };
};

const normalizePeriodRow = (row = {}) => {
  const rawPeriod = String(row.periodLabel || row.periodo || '').trim();
  const rawAnio = Number(row.anio || row.year || rawPeriod.split('-')[0] || 0);
  const semesterToken = (() => {
    if (row.semester === 'II' || row.semester === 2) return '2';
    if (row.semester === 'I' || row.semester === 1) return '1';
    if (/-2$|-II$/i.test(rawPeriod)) return '2';
    return '1';
  })();
  const formattedPeriod = formatAcademicPeriod(
    rawPeriod || (rawAnio ? `${rawAnio}-${semesterToken}` : '')
  );
  const periodOrder = Number(row.periodOrder) || (rawAnio * 10 + Number(semesterToken));
  return {
    anio: rawAnio,
    semesterToken,
    periodoLabel: formattedPeriod,
    periodOrder,
    inscritos: Number(row.inscritos || 0),
    admitidos: Number(row.admitidos || 0),
    primerCurso: Number(row.primerCurso || 0)
  };
};

const buildPeriodSummarySheet = ({
  normalizedPeriods,
  scopeInfo,
  totals,
  metadataLine,
  kpiLine
}) => {
  const colCount = 9;
  const lastColIdx = colCount - 1;
  const lastColLetter = XLSXStyle.utils.encode_col(lastColIdx);

  const subtitle = scopeInfo.scope === 'programa'
    ? `INFORME DE INGRESO ACADÉMICO — PROGRAMA: ${scopeInfo.programName.toUpperCase()}`
    : scopeInfo.scope === 'programas'
      ? `INFORME DE INGRESO ACADÉMICO — CONSOLIDADO (${scopeInfo.selectedProgs.length} PROGRAMAS)`
      : 'INFORME INSTITUCIONAL CONSOLIDADO — INSCRITOS, ADMITIDOS Y PRIMER CURSO';

  const headerDefs = [
    { label: 'AÑO', fillRgb: NAVY_PRIMARY, bottomRgb: BLUE_ACCENT },
    { label: 'PERÍODO', fillRgb: NAVY_SECONDARY, bottomRgb: BLUE_ACCENT },
    { label: 'INSCRITOS', fillRgb: INSCRITOS_HEADER, bottomRgb: '93C5FD' },
    { label: 'ADMITIDOS', fillRgb: ADMITIDOS_HEADER, bottomRgb: 'FCA5A5' },
    { label: 'PRIMER CURSO', fillRgb: PRIMER_CURSO_HEADER, bottomRgb: 'CBD5E1' },
    { label: 'SELECTIVIDAD\n(ADM / INS)', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: 'ABSORCIÓN\n(PC / ADM)', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: 'CONVERSIÓN\n(PC / INS)', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: 'VAR.\nINSCRITOS', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT }
  ];

  const headerRow = headerDefs.map((def) => makeCell(
    def.label,
    buildHeaderStyle({ fillRgb: def.fillRgb, bottomBorderRgb: def.bottomRgb })
  ));

  const aoa = [
    ...buildBannerRows({ subtitle, metadataLine, kpiLine, colCount }),
    headerRow
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS, { hpt: 28 }];
  const firstDataExcelRow = 7;
  const lastDataExcelRow = firstDataExcelRow + normalizedPeriods.length - 1;
  const totalExcelRow = lastDataExcelRow + 1;
  const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');

  normalizedPeriods.forEach((row, idx) => {
    const excelRow = firstDataExcelRow + idx;
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const sel = row.inscritos > 0 ? row.admitidos / row.inscritos : 0;
    const abs = row.admitidos > 0 ? row.primerCurso / row.admitidos : 0;
    const conv = row.inscritos > 0 ? row.primerCurso / row.inscritos : 0;

    let varCell;
    if (idx === 0) {
      varCell = makeCell('—', {
        font: { name: 'Calibri', sz: 10, color: { rgb: '94A3B8' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      });
    } else {
      const prevInscritos = normalizedPeriods[idx - 1].inscritos;
      const delta = prevInscritos > 0 ? (row.inscritos - prevInscritos) / prevInscritos : 0;
      const deltaColor = delta >= 0 ? '15803D' : 'B91C1C';
      varCell = makeCell(
        delta,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: deltaColor } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR((C${excelRow}-C${excelRow - 1})/C${excelRow - 1},0)`, numFmt: NUM_FMT_DELTA }
      );
    }

    aoa.push([
      makeCell(row.anio || '', {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(row.periodoLabel, {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: NAVY_SECONDARY } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(
        row.inscritos,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: INSCRITOS_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        row.admitidos,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: ADMITIDOS_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        row.primerCurso,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: PRIMER_CURSO_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        sel,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(D${excelRow}/C${excelRow},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        abs,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(E${excelRow}/D${excelRow},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        conv,
        {
          font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(E${excelRow}/C${excelRow},0)`, numFmt: NUM_FMT_PCT }
      ),
      varCell
    ]);
    rowMeta.push({ hpt: 20 });
  });

  // Footer 1: Total row
  const periodCount = normalizedPeriods.length;
  aoa.push([
    makeCell(
      scopeInfo.scope === 'programa' ? 'TOTAL PROGRAMA' : 'TOTAL GENERAL',
      buildTotalCellStyle({ align: 'left', isFirst: true })
    ),
    makeCell(
      `${periodCount} ${periodCount === 1 ? 'período' : 'períodos'}`,
      buildTotalCellStyle({ align: 'center' })
    ),
    makeCell(
      totals.totalInscritos,
      buildTotalCellStyle({ fillRgb: 'DBEAFE', textRgb: INSCRITOS_TEXT }),
      { formula: `SUM(C${firstDataExcelRow}:C${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      totals.totalAdmitidos,
      buildTotalCellStyle({ fillRgb: 'FEE2E2', textRgb: ADMITIDOS_TEXT }),
      { formula: `SUM(D${firstDataExcelRow}:D${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      totals.totalPrimerCurso,
      buildTotalCellStyle({ fillRgb: 'E2E8F0', textRgb: PRIMER_CURSO_SUBHEADER }),
      { formula: `SUM(E${firstDataExcelRow}:E${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      totals.selectividad,
      buildTotalCellStyle(),
      { formula: `IFERROR(D${totalExcelRow}/C${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      totals.absorcion,
      buildTotalCellStyle(),
      { formula: `IFERROR(E${totalExcelRow}/D${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      totals.conversionGlobal,
      buildTotalCellStyle(),
      { formula: `IFERROR(E${totalExcelRow}/C${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell('', buildTotalCellStyle({ align: 'center', isLast: true }))
  ]);
  rowMeta.push({ hpt: 26 });

  // Footer 2: Average row
  const avgSel = periodCount > 0
    ? normalizedPeriods.reduce((acc, r) => acc + (r.inscritos > 0 ? r.admitidos / r.inscritos : 0), 0) / periodCount
    : 0;
  const avgAbs = periodCount > 0
    ? normalizedPeriods.reduce((acc, r) => acc + (r.admitidos > 0 ? r.primerCurso / r.admitidos : 0), 0) / periodCount
    : 0;
  const avgConv = periodCount > 0
    ? normalizedPeriods.reduce((acc, r) => acc + (r.inscritos > 0 ? r.primerCurso / r.inscritos : 0), 0) / periodCount
    : 0;

  aoa.push([
    makeCell('PROMEDIO POR PERÍODO', buildAverageCellStyle({ align: 'left', isFirst: true })),
    makeCell('', buildAverageCellStyle({ align: 'center' })),
    makeCell(
      periodCount > 0 ? totals.totalInscritos / periodCount : 0,
      buildAverageCellStyle(),
      { formula: `AVERAGE(C${firstDataExcelRow}:C${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }
    ),
    makeCell(
      periodCount > 0 ? totals.totalAdmitidos / periodCount : 0,
      buildAverageCellStyle(),
      { formula: `AVERAGE(D${firstDataExcelRow}:D${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }
    ),
    makeCell(
      periodCount > 0 ? totals.totalPrimerCurso / periodCount : 0,
      buildAverageCellStyle(),
      { formula: `AVERAGE(E${firstDataExcelRow}:E${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }
    ),
    makeCell(
      avgSel,
      buildAverageCellStyle(),
      { formula: `IFERROR(AVERAGE(F${firstDataExcelRow}:F${lastDataExcelRow}),0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      avgAbs,
      buildAverageCellStyle(),
      { formula: `IFERROR(AVERAGE(G${firstDataExcelRow}:G${lastDataExcelRow}),0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      avgConv,
      buildAverageCellStyle(),
      { formula: `IFERROR(AVERAGE(H${firstDataExcelRow}:H${lastDataExcelRow}),0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell('', buildAverageCellStyle({ align: 'center', isLast: true }))
  ]);
  rowMeta.push({ hpt: 22 });

  // Spacer + explanatory note
  const noteRowIdx = aoa.length + 1;
  aoa.push([]);
  rowMeta.push({ hpt: 8 });
  aoa.push(
    makeMergedBannerRow(
      'Nota: Selectividad = Admitidos / Inscritos | Absorción = Primer Curso / Admitidos | Conversión Global = Primer Curso / Inscritos | Var. Inscritos = variación porcentual respecto al período inmediatamente anterior.',
      colCount,
      {
        font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '475569' } },
        fill: solidFill('F8FAFC'),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true }
      }
    )
  );
  rowMeta.push({ hpt: 22 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [
    ...buildBannerMerges(lastColIdx),
    { s: { r: noteRowIdx, c: 0 }, e: { r: noteRowIdx, c: lastColIdx } }
  ];
  ws['!autofilter'] = { ref: `A6:${lastColLetter}${lastDataExcelRow}` };
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: 11 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
    { wch: 16 },
    { wch: 18 },
    { wch: 17 },
    { wch: 17 },
    { wch: 15 }
  ];

  return ws;
};

const buildAnnualComparisonSheet = ({
  normalizedPeriods,
  scopeInfo,
  totals,
  metadataLine,
  kpiLine
}) => {
  const yearMap = new Map();
  normalizedPeriods.forEach((row) => {
    const yr = row.anio;
    if (!yr) return;
    if (!yearMap.has(yr)) {
      yearMap.set(yr, {
        anio: yr,
        ins1: 0,
        ins2: 0,
        adm1: 0,
        adm2: 0,
        pc1: 0,
        pc2: 0
      });
    }
    const target = yearMap.get(yr);
    if (row.semesterToken === '2') {
      target.ins2 += row.inscritos;
      target.adm2 += row.admitidos;
      target.pc2 += row.primerCurso;
    } else {
      target.ins1 += row.inscritos;
      target.adm1 += row.admitidos;
      target.pc1 += row.primerCurso;
    }
  });

  const annualRows = Array.from(yearMap.values()).sort((a, b) => a.anio - b.anio);
  const colCount = 13;
  const lastColIdx = colCount - 1;

  const scopeLabelShort = scopeInfo.scope === 'programa'
    ? `PROGRAMA: ${scopeInfo.programName.toUpperCase()}`
    : scopeInfo.scope === 'programas'
      ? `CONSOLIDADO (${scopeInfo.selectedProgs.length} PROGRAMAS)`
      : 'CONSOLIDADO INSTITUCIONAL';

  const groupRowStyle = (fillRgb) => ({
    font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
    fill: solidFill(fillRgb),
    alignment: { horizontal: 'center', vertical: 'center' },
    border: {
      top: { style: 'thin', color: { rgb: fillRgb } },
      bottom: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } },
      left: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } },
      right: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } }
    }
  });

  const subHeaderStyle = (fillRgb, bottomRgb = SKY_ACCENT) => ({
    font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: 'FFFFFF' } },
    fill: solidFill(fillRgb),
    alignment: { horizontal: 'center', vertical: 'center' },
    border: {
      top: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } },
      bottom: { style: 'medium', color: { rgb: bottomRgb } },
      left: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } },
      right: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } }
    }
  });

  const aoaHeaderGroup = [
    makeCell('AÑO', groupRowStyle(NAVY_PRIMARY)),
    makeCell('INSCRITOS', groupRowStyle(INSCRITOS_HEADER)),
    makeCell('', groupRowStyle(INSCRITOS_HEADER)),
    makeCell('', groupRowStyle(INSCRITOS_HEADER)),
    makeCell('ADMITIDOS', groupRowStyle(ADMITIDOS_HEADER)),
    makeCell('', groupRowStyle(ADMITIDOS_HEADER)),
    makeCell('', groupRowStyle(ADMITIDOS_HEADER)),
    makeCell('PRIMER CURSO', groupRowStyle(PRIMER_CURSO_HEADER)),
    makeCell('', groupRowStyle(PRIMER_CURSO_HEADER)),
    makeCell('', groupRowStyle(PRIMER_CURSO_HEADER)),
    makeCell('TASAS ANUALES', groupRowStyle(NAVY_PRIMARY)),
    makeCell('', groupRowStyle(NAVY_PRIMARY)),
    makeCell('', groupRowStyle(NAVY_PRIMARY))
  ];

  const aoaSubHeader = [
    makeCell('', subHeaderStyle(NAVY_PRIMARY, BLUE_ACCENT)),
    makeCell('IP', subHeaderStyle(INSCRITOS_SUBHEADER, '93C5FD')),
    makeCell('IIP', subHeaderStyle(INSCRITOS_SUBHEADER, '93C5FD')),
    makeCell('Total', subHeaderStyle(INSCRITOS_HEADER, '93C5FD')),
    makeCell('IP', subHeaderStyle(ADMITIDOS_SUBHEADER, 'FCA5A5')),
    makeCell('IIP', subHeaderStyle(ADMITIDOS_SUBHEADER, 'FCA5A5')),
    makeCell('Total', subHeaderStyle(ADMITIDOS_HEADER, 'FCA5A5')),
    makeCell('IP', subHeaderStyle(PRIMER_CURSO_SUBHEADER, 'CBD5E1')),
    makeCell('IIP', subHeaderStyle(PRIMER_CURSO_SUBHEADER, 'CBD5E1')),
    makeCell('Total', subHeaderStyle(PRIMER_CURSO_HEADER, 'CBD5E1')),
    makeCell('Selectividad', subHeaderStyle(NAVY_SECONDARY, SKY_ACCENT)),
    makeCell('Absorción', subHeaderStyle(NAVY_SECONDARY, SKY_ACCENT)),
    makeCell('Conversión', subHeaderStyle(NAVY_SECONDARY, SKY_ACCENT))
  ];

  const aoa = [
    ...buildBannerRows({
      subtitle: `COMPARATIVO ANUAL (IP vs IIP) — ${scopeLabelShort}`,
      metadataLine,
      kpiLine,
      colCount
    }),
    aoaHeaderGroup,
    aoaSubHeader
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS, { hpt: 22 }, { hpt: 22 }];
  const firstDataExcelRow = 8;
  const lastDataExcelRow = firstDataExcelRow + annualRows.length - 1;
  const totalExcelRow = lastDataExcelRow + 1;
  const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');

  annualRows.forEach((row, idx) => {
    const r = firstDataExcelRow + idx;
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const insTot = row.ins1 + row.ins2;
    const admTot = row.adm1 + row.adm2;
    const pcTot = row.pc1 + row.pc2;

    const semCell = (val, textRgb = '334155') => makeCell(
      val,
      {
        font: { name: 'Calibri', sz: 9.5, color: { rgb: val > 0 ? textRgb : '94A3B8' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'right', vertical: 'center' },
        border: gridBorder
      },
      { numFmt: NUM_FMT_PERIOD }
    );

    aoa.push([
      makeCell(row.anio, {
        font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: NAVY_PRIMARY } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      semCell(row.ins1),
      semCell(row.ins2),
      makeCell(
        insTot,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: INSCRITOS_TEXT } },
          fill: solidFill(INSCRITOS_TINT),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `SUM(B${r}:C${r})`, numFmt: NUM_FMT_INT }
      ),
      semCell(row.adm1),
      semCell(row.adm2),
      makeCell(
        admTot,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: ADMITIDOS_TEXT } },
          fill: solidFill(ADMITIDOS_TINT),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `SUM(E${r}:F${r})`, numFmt: NUM_FMT_INT }
      ),
      semCell(row.pc1),
      semCell(row.pc2),
      makeCell(
        pcTot,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: PRIMER_CURSO_SUBHEADER } },
          fill: solidFill(PRIMER_CURSO_TINT),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `SUM(H${r}:I${r})`, numFmt: NUM_FMT_INT }
      ),
      makeCell(
        insTot > 0 ? admTot / insTot : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(G${r}/D${r},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        admTot > 0 ? pcTot / admTot : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(J${r}/G${r},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        insTot > 0 ? pcTot / insTot : 0,
        {
          font: { name: 'Calibri', sz: 9.5, color: { rgb: '475569' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(J${r}/D${r},0)`, numFmt: NUM_FMT_PCT }
      )
    ]);
    rowMeta.push({ hpt: 20 });
  });

  // Totals across years
  const sumCols = annualRows.reduce((acc, r) => ({
    ins1: acc.ins1 + r.ins1,
    ins2: acc.ins2 + r.ins2,
    adm1: acc.adm1 + r.adm1,
    adm2: acc.adm2 + r.adm2,
    pc1: acc.pc1 + r.pc1,
    pc2: acc.pc2 + r.pc2
  }), { ins1: 0, ins2: 0, adm1: 0, adm2: 0, pc1: 0, pc2: 0 });

  aoa.push([
    makeCell('TOTAL', buildTotalCellStyle({ align: 'center', isFirst: true })),
    makeCell(sumCols.ins1, buildTotalCellStyle(), { formula: `SUM(B${firstDataExcelRow}:B${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }),
    makeCell(sumCols.ins2, buildTotalCellStyle(), { formula: `SUM(C${firstDataExcelRow}:C${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }),
    makeCell(totals.totalInscritos, buildTotalCellStyle({ fillRgb: 'DBEAFE', textRgb: INSCRITOS_TEXT }), { formula: `SUM(D${firstDataExcelRow}:D${lastDataExcelRow})`, numFmt: NUM_FMT_INT }),
    makeCell(sumCols.adm1, buildTotalCellStyle(), { formula: `SUM(E${firstDataExcelRow}:E${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }),
    makeCell(sumCols.adm2, buildTotalCellStyle(), { formula: `SUM(F${firstDataExcelRow}:F${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }),
    makeCell(totals.totalAdmitidos, buildTotalCellStyle({ fillRgb: 'FEE2E2', textRgb: ADMITIDOS_TEXT }), { formula: `SUM(G${firstDataExcelRow}:G${lastDataExcelRow})`, numFmt: NUM_FMT_INT }),
    makeCell(sumCols.pc1, buildTotalCellStyle(), { formula: `SUM(H${firstDataExcelRow}:H${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }),
    makeCell(sumCols.pc2, buildTotalCellStyle(), { formula: `SUM(I${firstDataExcelRow}:I${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }),
    makeCell(totals.totalPrimerCurso, buildTotalCellStyle({ fillRgb: 'E2E8F0', textRgb: PRIMER_CURSO_SUBHEADER }), { formula: `SUM(J${firstDataExcelRow}:J${lastDataExcelRow})`, numFmt: NUM_FMT_INT }),
    makeCell(totals.selectividad, buildTotalCellStyle(), { formula: `IFERROR(G${totalExcelRow}/D${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }),
    makeCell(totals.absorcion, buildTotalCellStyle(), { formula: `IFERROR(J${totalExcelRow}/G${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }),
    makeCell(totals.conversionGlobal, buildTotalCellStyle({ isLast: true }), { formula: `IFERROR(J${totalExcelRow}/D${totalExcelRow},0)`, numFmt: NUM_FMT_PCT })
  ]);
  rowMeta.push({ hpt: 26 });

  // Average annual row
  const yrCount = annualRows.length || 1;
  const avgAnnualSel = annualRows.reduce((acc, r) => acc + ((r.ins1 + r.ins2) > 0 ? (r.adm1 + r.adm2) / (r.ins1 + r.ins2) : 0), 0) / yrCount;
  const avgAnnualAbs = annualRows.reduce((acc, r) => acc + ((r.adm1 + r.adm2) > 0 ? (r.pc1 + r.pc2) / (r.adm1 + r.adm2) : 0), 0) / yrCount;
  const avgAnnualConv = annualRows.reduce((acc, r) => acc + ((r.ins1 + r.ins2) > 0 ? (r.pc1 + r.pc2) / (r.ins1 + r.ins2) : 0), 0) / yrCount;

  aoa.push([
    makeCell('PROMEDIO ANUAL', buildAverageCellStyle({ align: 'center', isFirst: true })),
    makeCell(sumCols.ins1 / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(B${firstDataExcelRow}:B${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(sumCols.ins2 / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(C${firstDataExcelRow}:C${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(totals.totalInscritos / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(D${firstDataExcelRow}:D${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(sumCols.adm1 / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(E${firstDataExcelRow}:E${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(sumCols.adm2 / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(F${firstDataExcelRow}:F${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(totals.totalAdmitidos / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(G${firstDataExcelRow}:G${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(sumCols.pc1 / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(H${firstDataExcelRow}:H${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(sumCols.pc2 / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(I${firstDataExcelRow}:I${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(totals.totalPrimerCurso / yrCount, buildAverageCellStyle(), { formula: `AVERAGE(J${firstDataExcelRow}:J${lastDataExcelRow})`, numFmt: NUM_FMT_AVG }),
    makeCell(avgAnnualSel, buildAverageCellStyle(), { formula: `IFERROR(AVERAGE(K${firstDataExcelRow}:K${lastDataExcelRow}),0)`, numFmt: NUM_FMT_PCT }),
    makeCell(avgAnnualAbs, buildAverageCellStyle(), { formula: `IFERROR(AVERAGE(L${firstDataExcelRow}:L${lastDataExcelRow}),0)`, numFmt: NUM_FMT_PCT }),
    makeCell(avgAnnualConv, buildAverageCellStyle({ isLast: true }), { formula: `IFERROR(AVERAGE(M${firstDataExcelRow}:M${lastDataExcelRow}),0)`, numFmt: NUM_FMT_PCT })
  ]);
  rowMeta.push({ hpt: 22 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [
    ...buildBannerMerges(lastColIdx),
    { s: { r: 5, c: 0 }, e: { r: 6, c: 0 } },
    { s: { r: 5, c: 1 }, e: { r: 5, c: 3 } },
    { s: { r: 5, c: 4 }, e: { r: 5, c: 6 } },
    { s: { r: 5, c: 7 }, e: { r: 5, c: 9 } },
    { s: { r: 5, c: 10 }, e: { r: 5, c: 12 } }
  ];
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: 16 },
    { wch: 11 }, { wch: 11 }, { wch: 13 },
    { wch: 11 }, { wch: 11 }, { wch: 13 },
    { wch: 11 }, { wch: 11 }, { wch: 13 },
    { wch: 14 }, { wch: 13 }, { wch: 13 }
  ];

  return ws;
};

const buildProgramSummarySheet = ({
  programSummaries,
  totals,
  metadataLine,
  kpiLine
}) => {
  const sorted = [...programSummaries]
    .map((item) => ({
      programa: String(item.programa || 'Sin programa').trim(),
      facultad: String(item.facultad || 'Sin facultad').trim(),
      nivel: String(item.nivel || 'Pregrado').trim(),
      inscritos: Number(item.inscritos || 0),
      admitidos: Number(item.admitidos || 0),
      primerCurso: Number(item.primerCurso || 0)
    }))
    .sort((a, b) => (
      (b.inscritos - a.inscritos)
      || (b.admitidos - a.admitidos)
      || a.programa.localeCompare(b.programa, 'es')
    ));

  const colCount = 11;
  const lastColIdx = colCount - 1;
  const lastColLetter = XLSXStyle.utils.encode_col(lastColIdx);

  const headerDefs = [
    { label: '#', fillRgb: NAVY_PRIMARY, bottomRgb: BLUE_ACCENT },
    { label: 'FACULTAD', fillRgb: NAVY_PRIMARY, bottomRgb: BLUE_ACCENT, align: 'left' },
    { label: 'NIVEL', fillRgb: NAVY_SECONDARY, bottomRgb: BLUE_ACCENT },
    { label: 'PROGRAMA ACADÉMICO', fillRgb: NAVY_PRIMARY, bottomRgb: BLUE_ACCENT, align: 'left' },
    { label: 'INSCRITOS', fillRgb: INSCRITOS_HEADER, bottomRgb: '93C5FD' },
    { label: 'ADMITIDOS', fillRgb: ADMITIDOS_HEADER, bottomRgb: 'FCA5A5' },
    { label: 'PRIMER CURSO', fillRgb: PRIMER_CURSO_HEADER, bottomRgb: 'CBD5E1' },
    { label: 'SELECTIVIDAD %', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: 'ABSORCIÓN %', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: 'CONVERSIÓN %', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: '% PART.\nINSCRITOS', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT }
  ];

  const headerRow = headerDefs.map((def) => makeCell(
    def.label,
    buildHeaderStyle({ fillRgb: def.fillRgb, bottomBorderRgb: def.bottomRgb, align: def.align || 'center' })
  ));

  const aoa = [
    ...buildBannerRows({
      subtitle: 'RESUMEN COMPARATIVO POR PROGRAMA ACADÉMICO — INSCRITOS, ADMITIDOS Y PRIMER CURSO',
      metadataLine,
      kpiLine,
      colCount
    }),
    headerRow
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS, { hpt: 28 }];
  const firstDataExcelRow = 7;
  const lastDataExcelRow = firstDataExcelRow + sorted.length - 1;
  const totalExcelRow = lastDataExcelRow + 1;
  const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');

  let maxFacLen = 28;
  let maxProgLen = 36;

  const progSumInscritos = sorted.reduce((acc, item) => acc + item.inscritos, 0);
  const progSumAdmitidos = sorted.reduce((acc, item) => acc + item.admitidos, 0);
  const progSumPrimerCurso = sorted.reduce((acc, item) => acc + item.primerCurso, 0);
  const shareDenominator = progSumInscritos || totals.totalInscritos || 1;

  sorted.forEach((item, idx) => {
    const r = firstDataExcelRow + idx;
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const palette = getFacultyExcelPalette(item.facultad);
    const facUpper = item.facultad.toUpperCase();
    const progUpper = item.programa.toUpperCase();
    const isPosgrado = /POSGRADO|MAESTRIA|ESPECIALIZACION|DOCTORADO/i.test(item.nivel);

    maxFacLen = Math.max(maxFacLen, facUpper.length);
    maxProgLen = Math.max(maxProgLen, progUpper.length);

    aoa.push([
      makeCell(idx + 1, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '64748B' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(facUpper, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: palette.text } },
        fill: solidFill(palette.tint),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: {
          ...uniformBorder(palette.border, 'thin'),
          left: { style: 'medium', color: { rgb: palette.accent } }
        }
      }),
      makeCell(item.nivel, {
        font: { name: 'Calibri', sz: 9, bold: true, color: { rgb: isPosgrado ? '5B21B6' : '075985' } },
        fill: solidFill(isPosgrado ? 'EDE9FE' : 'E0F2FE'),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(progUpper, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '0F172A' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: gridBorder
      }),
      makeCell(
        item.inscritos,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: INSCRITOS_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        item.admitidos,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: ADMITIDOS_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        item.primerCurso,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: PRIMER_CURSO_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        item.inscritos > 0 ? item.admitidos / item.inscritos : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(F${r}/E${r},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        item.admitidos > 0 ? item.primerCurso / item.admitidos : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(G${r}/F${r},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        item.inscritos > 0 ? item.primerCurso / item.inscritos : 0,
        {
          font: { name: 'Calibri', sz: 9.5, color: { rgb: '475569' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(G${r}/E${r},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        item.inscritos / shareDenominator,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: palette.text } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(E${r}/$E$${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
      )
    ]);
    rowMeta.push({ hpt: 21 });
  });

  aoa.push([
    makeCell('', buildTotalCellStyle({ align: 'center', isFirst: true })),
    makeCell('TOTAL GENERAL INSTITUCIONAL', buildTotalCellStyle({ align: 'left' })),
    makeCell('', buildTotalCellStyle({ align: 'center' })),
    makeCell(`${sorted.length} programas`, buildTotalCellStyle({ align: 'left', fontSize: 10 })),
    makeCell(
      progSumInscritos,
      buildTotalCellStyle({ fillRgb: 'DBEAFE', textRgb: INSCRITOS_TEXT }),
      { formula: `SUM(E${firstDataExcelRow}:E${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      progSumAdmitidos,
      buildTotalCellStyle({ fillRgb: 'FEE2E2', textRgb: ADMITIDOS_TEXT }),
      { formula: `SUM(F${firstDataExcelRow}:F${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      progSumPrimerCurso,
      buildTotalCellStyle({ fillRgb: 'E2E8F0', textRgb: PRIMER_CURSO_SUBHEADER }),
      { formula: `SUM(G${firstDataExcelRow}:G${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      progSumInscritos > 0 ? progSumAdmitidos / progSumInscritos : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(F${totalExcelRow}/E${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      progSumAdmitidos > 0 ? progSumPrimerCurso / progSumAdmitidos : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(G${totalExcelRow}/F${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      progSumInscritos > 0 ? progSumPrimerCurso / progSumInscritos : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(G${totalExcelRow}/E${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(1, buildTotalCellStyle({ isLast: true }), { numFmt: NUM_FMT_PCT })
  ]);
  rowMeta.push({ hpt: 26 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = buildBannerMerges(lastColIdx);
  if (sorted.length > 0) {
    ws['!autofilter'] = { ref: `A6:${lastColLetter}${lastDataExcelRow}` };
  }
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: 6 },
    { wch: Math.min(42, Math.max(28, maxFacLen + 4)) },
    { wch: 12 },
    { wch: Math.min(54, Math.max(34, maxProgLen + 4)) },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 }
  ];

  return ws;
};

const buildProgramPeriodDetailSheet = ({
  detailRows,
  metadataLine,
  kpiLine
}) => {
  const sorted = [...detailRows]
    .map((item) => {
      const formattedPeriod = formatAcademicPeriod(item.periodo || item.periodLabel || '');
      const anio = Number(item.anio || String(formattedPeriod).split('-')[0] || 0);
      const semSort = /-II$/i.test(formattedPeriod) ? 2 : 1;
      return {
        facultad: String(item.facultad || 'Sin facultad').trim(),
        nivel: String(item.nivel || 'Pregrado').trim(),
        programa: String(item.programa || 'Sin programa').trim(),
        anio,
        periodo: formattedPeriod,
        periodOrder: Number(item.periodOrder) || (anio * 10 + semSort),
        inscritos: Number(item.inscritos || 0),
        admitidos: Number(item.admitidos || 0),
        primerCurso: Number(item.primerCurso || 0)
      };
    })
    .sort((a, b) => (
      (b.periodOrder - a.periodOrder)
      || a.programa.localeCompare(b.programa, 'es')
    ));

  const colCount = 10;
  const lastColIdx = colCount - 1;
  const lastColLetter = XLSXStyle.utils.encode_col(lastColIdx);

  const headerDefs = [
    { label: 'FACULTAD', fillRgb: NAVY_PRIMARY, bottomRgb: BLUE_ACCENT, align: 'left' },
    { label: 'NIVEL', fillRgb: NAVY_SECONDARY, bottomRgb: BLUE_ACCENT },
    { label: 'PROGRAMA ACADÉMICO', fillRgb: NAVY_PRIMARY, bottomRgb: BLUE_ACCENT, align: 'left' },
    { label: 'AÑO', fillRgb: NAVY_SECONDARY, bottomRgb: BLUE_ACCENT },
    { label: 'PERÍODO', fillRgb: NAVY_SECONDARY, bottomRgb: BLUE_ACCENT },
    { label: 'INSCRITOS', fillRgb: INSCRITOS_HEADER, bottomRgb: '93C5FD' },
    { label: 'ADMITIDOS', fillRgb: ADMITIDOS_HEADER, bottomRgb: 'FCA5A5' },
    { label: 'PRIMER CURSO', fillRgb: PRIMER_CURSO_HEADER, bottomRgb: 'CBD5E1' },
    { label: 'SELECTIVIDAD %', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT },
    { label: 'ABSORCIÓN %', fillRgb: NAVY_PRIMARY, bottomRgb: SKY_ACCENT }
  ];

  const headerRow = headerDefs.map((def) => makeCell(
    def.label,
    buildHeaderStyle({ fillRgb: def.fillRgb, bottomBorderRgb: def.bottomRgb, align: def.align || 'center' })
  ));

  const aoa = [
    ...buildBannerRows({
      subtitle: 'DETALLE CONSOLIDADO POR PROGRAMA Y PERÍODO ACADÉMICO',
      metadataLine,
      kpiLine,
      colCount
    }),
    headerRow
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS, { hpt: 28 }];
  const firstDataExcelRow = 7;
  const lastDataExcelRow = firstDataExcelRow + sorted.length - 1;
  const totalExcelRow = lastDataExcelRow + 1;
  const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');

  let maxFacLen = 28;
  let maxProgLen = 36;

  sorted.forEach((item, idx) => {
    const r = firstDataExcelRow + idx;
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const palette = getFacultyExcelPalette(item.facultad);
    const facUpper = item.facultad.toUpperCase();
    const progUpper = item.programa.toUpperCase();
    const isPosgrado = /POSGRADO|MAESTRIA|ESPECIALIZACION|DOCTORADO/i.test(item.nivel);

    maxFacLen = Math.max(maxFacLen, facUpper.length);
    maxProgLen = Math.max(maxProgLen, progUpper.length);

    aoa.push([
      makeCell(facUpper, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: palette.text } },
        fill: solidFill(palette.tint),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: {
          ...uniformBorder(palette.border, 'thin'),
          left: { style: 'medium', color: { rgb: palette.accent } }
        }
      }),
      makeCell(item.nivel, {
        font: { name: 'Calibri', sz: 9, bold: true, color: { rgb: isPosgrado ? '5B21B6' : '075985' } },
        fill: solidFill(isPosgrado ? 'EDE9FE' : 'E0F2FE'),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(progUpper, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '0F172A' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: gridBorder
      }),
      makeCell(item.anio || '', {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '334155' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(item.periodo, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: NAVY_SECONDARY } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(
        item.inscritos,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: INSCRITOS_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        item.admitidos,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: ADMITIDOS_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        item.primerCurso,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: PRIMER_CURSO_TEXT } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      ),
      makeCell(
        item.inscritos > 0 ? item.admitidos / item.inscritos : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(G${r}/F${r},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        item.admitidos > 0 ? item.primerCurso / item.admitidos : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(H${r}/G${r},0)`, numFmt: NUM_FMT_PCT }
      )
    ]);
    rowMeta.push({ hpt: 20 });
  });

  const detSumIns = sorted.reduce((acc, item) => acc + item.inscritos, 0);
  const detSumAdm = sorted.reduce((acc, item) => acc + item.admitidos, 0);
  const detSumPc = sorted.reduce((acc, item) => acc + item.primerCurso, 0);

  aoa.push([
    makeCell('TOTAL GENERAL INSTITUCIONAL', buildTotalCellStyle({ align: 'left', isFirst: true })),
    makeCell('', buildTotalCellStyle({ align: 'center' })),
    makeCell(`${sorted.length} registros`, buildTotalCellStyle({ align: 'left', fontSize: 10 })),
    makeCell('', buildTotalCellStyle({ align: 'center' })),
    makeCell('', buildTotalCellStyle({ align: 'center' })),
    makeCell(
      detSumIns,
      buildTotalCellStyle({ fillRgb: 'DBEAFE', textRgb: INSCRITOS_TEXT }),
      { formula: `SUM(F${firstDataExcelRow}:F${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      detSumAdm,
      buildTotalCellStyle({ fillRgb: 'FEE2E2', textRgb: ADMITIDOS_TEXT }),
      { formula: `SUM(G${firstDataExcelRow}:G${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      detSumPc,
      buildTotalCellStyle({ fillRgb: 'E2E8F0', textRgb: PRIMER_CURSO_SUBHEADER }),
      { formula: `SUM(H${firstDataExcelRow}:H${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      detSumIns > 0 ? detSumAdm / detSumIns : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(G${totalExcelRow}/F${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    ),
    makeCell(
      detSumAdm > 0 ? detSumPc / detSumAdm : 0,
      buildTotalCellStyle({ isLast: true }),
      { formula: `IFERROR(H${totalExcelRow}/G${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
    )
  ]);
  rowMeta.push({ hpt: 26 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = buildBannerMerges(lastColIdx);
  if (sorted.length > 0) {
    ws['!autofilter'] = { ref: `A6:${lastColLetter}${lastDataExcelRow}` };
  }
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: Math.min(42, Math.max(28, maxFacLen + 4)) },
    { wch: 12 },
    { wch: Math.min(54, Math.max(34, maxProgLen + 4)) },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
    { wch: 14 }
  ];

  return ws;
};

/**
 * Builds a professionally styled multi-sheet Excel workbook for
 * "Inscritos, Admitidos y Primer Curso", automatically adapted to the active scope
 * (single program, subset of programs, or institutional consolidation).
 */
export const buildFlujoIngresoExcelWorkbook = ({
  periodRows = [],
  programSummaries = [],
  detailRows = [],
  filters = {},
  catalogCounts = {},
  generatedAt = new Date()
} = {}) => {
  if (!Array.isArray(periodRows) || periodRows.length === 0) {
    throw new Error('No hay datos de ingreso académico para exportar');
  }

  const normalizedPeriods = periodRows
    .map(normalizePeriodRow)
    .sort((a, b) => a.periodOrder - b.periodOrder);

  const scopeInfo = resolveFlujoExportScope({
    filters,
    catalogCounts,
    programSummaries
  });

  const totalInscritos = normalizedPeriods.reduce((acc, row) => acc + row.inscritos, 0);
  const totalAdmitidos = normalizedPeriods.reduce((acc, row) => acc + row.admitidos, 0);
  const totalPrimerCurso = normalizedPeriods.reduce((acc, row) => acc + row.primerCurso, 0);
  const selectividad = totalInscritos > 0 ? totalAdmitidos / totalInscritos : 0;
  const absorcion = totalAdmitidos > 0 ? totalPrimerCurso / totalAdmitidos : 0;
  const conversionGlobal = totalInscritos > 0 ? totalPrimerCurso / totalInscritos : 0;

  const totals = {
    totalInscritos,
    totalAdmitidos,
    totalPrimerCurso,
    selectividad,
    absorcion,
    conversionGlobal
  };

  const dateFormatted = generatedAt.toLocaleString('es-CO');
  let metadataLine;
  if (scopeInfo.scope === 'programa') {
    const scopeParts = [`Alcance: Programa (${scopeInfo.programName.toUpperCase()})`];
    if (scopeInfo.programFaculty) scopeParts.push(`Facultad: ${scopeInfo.programFaculty}`);
    if (scopeInfo.programLevel) scopeParts.push(`Nivel: ${scopeInfo.programLevel}`);
    scopeParts.push(`Años: ${scopeInfo.aniosText}`);
    scopeParts.push(`Períodos: ${scopeInfo.periodosText}`);
    metadataLine = `${scopeParts.join(' | ')}   ·   Generado: ${dateFormatted}`;
  } else {
    const scopeText = scopeInfo.scope === 'institucional'
      ? 'Institucional'
      : `${scopeInfo.selectedProgs.length} programas seleccionados`;
    metadataLine = `Alcance: ${scopeText} | Filtros: Años: ${scopeInfo.aniosText} | Períodos: ${scopeInfo.periodosText} | Programas: ${scopeInfo.programasText}   ·   Generado: ${dateFormatted}`;
  }

  const kpiParts = [
    `Inscritos: ${NUMBER_FORMATTER.format(totalInscritos)}`,
    `Admitidos: ${NUMBER_FORMATTER.format(totalAdmitidos)} (${(selectividad * 100).toFixed(1)}% selectividad)`,
    `Primer Curso: ${NUMBER_FORMATTER.format(totalPrimerCurso)} (${(absorcion * 100).toFixed(1)}% absorción)`,
    `Conversión global: ${(conversionGlobal * 100).toFixed(1)}%`,
    `Períodos: ${normalizedPeriods.length}`
  ];
  if (scopeInfo.scope !== 'programa' && programSummaries.length > 0) {
    kpiParts.push(`Programas: ${programSummaries.length}`);
  }
  const kpiLine = kpiParts.join('   |   ');

  const workbook = XLSXStyle.utils.book_new();
  XLSXStyle.utils.book_append_sheet(
    workbook,
    buildPeriodSummarySheet({ normalizedPeriods, scopeInfo, totals, metadataLine, kpiLine }),
    'Resumen por Período'
  );
  XLSXStyle.utils.book_append_sheet(
    workbook,
    buildAnnualComparisonSheet({ normalizedPeriods, scopeInfo, totals, metadataLine, kpiLine }),
    'Comparativo Anual'
  );

  if (scopeInfo.scope !== 'programa' && Array.isArray(programSummaries) && programSummaries.length > 0) {
    XLSXStyle.utils.book_append_sheet(
      workbook,
      buildProgramSummarySheet({ programSummaries, totals, metadataLine, kpiLine }),
      'Resumen por Programa'
    );
  }

  if (scopeInfo.scope !== 'programa' && Array.isArray(detailRows) && detailRows.length > 0) {
    XLSXStyle.utils.book_append_sheet(
      workbook,
      buildProgramPeriodDetailSheet({ detailRows, metadataLine, kpiLine }),
      'Detalle Programa y Período'
    );
  }

  const yyyy = generatedAt.getFullYear();
  const mm = String(generatedAt.getMonth() + 1).padStart(2, '0');
  const dd = String(generatedAt.getDate()).padStart(2, '0');
  const dateTag = `${yyyy}-${mm}-${dd}`;
  const yearTag = !scopeInfo.allAnios && scopeInfo.selectedAnios.length
    ? slugify(scopeInfo.selectedAnios.slice(0, 3).join('-'))
    : '';

  let filename;
  if (scopeInfo.scope === 'programa') {
    const progSlug = slugify(scopeInfo.programName).slice(0, 42) || 'programa';
    filename = `ingreso_academico_${progSlug}_${dateTag}.xlsx`;
  } else if (scopeInfo.scope === 'programas') {
    filename = yearTag
      ? `ingreso_academico_${scopeInfo.selectedProgs.length}_programas_${yearTag}_${dateTag}.xlsx`
      : `ingreso_academico_${scopeInfo.selectedProgs.length}_programas_${dateTag}.xlsx`;
  } else {
    filename = yearTag
      ? `ingreso_academico_institucional_${yearTag}_${dateTag}.xlsx`
      : `ingreso_academico_institucional_${dateTag}.xlsx`;
  }

  return {
    workbook,
    filename,
    scope: scopeInfo.scope,
    summary: {
      totalInscritos,
      totalAdmitidos,
      totalPrimerCurso,
      selectividad,
      absorcion,
      conversionGlobal,
      periods: normalizedPeriods.length,
      programs: scopeInfo.scope === 'programa' ? 1 : programSummaries.length
    }
  };
};

/**
 * Generates and downloads the styled Excel workbook for Inscritos, Admitidos y Primer Curso.
 */
export const exportFlujoIngresoExcel = (params = {}) => {
  if (!Array.isArray(params.periodRows) || params.periodRows.length === 0) {
    return false;
  }
  const { workbook, filename, scope, summary } = buildFlujoIngresoExcelWorkbook(params);
  XLSXStyle.writeFile(workbook, filename);
  return { filename, scope, summary };
};
