import XLSXStyle from 'xlsx-js-style';

const NUMBER_FORMATTER = new Intl.NumberFormat('es-CO');

const NUM_FMT_PERIOD = '#,##0;-#,##0;"-"';
const NUM_FMT_INT = '#,##0';
const NUM_FMT_AVG = '#,##0.0';
const NUM_FMT_PCT = '0.0%';

const THIN_GRID_COLOR = 'E2E8F0';
const HEADER_BORDER_COLOR = 'FFFFFF';
const NAVY_PRIMARY = '0F2F57';
const NAVY_SECONDARY = '153E69';
const BLUE_ACCENT = '2563EB';
const SKY_ACCENT = '38BDF8';

const FACULTY_PALETTES = [
  {
    match: ['ARQUITECTURA', 'ARTES'],
    palette: { accent: '0284C7', tint: 'E0F2FE', text: '075985', border: '7DD3FC' }
  },
  {
    match: ['ADMINISTRATIVA', 'CONTABLE', 'EMPRESA'],
    palette: { accent: '1D4ED8', tint: 'DBEAFE', text: '1E3A8A', border: '93C5FD' }
  },
  {
    match: ['SOCIAL', 'HUMANA', 'DERECHO'],
    palette: { accent: '7C3AED', tint: 'EDE9FE', text: '5B21B6', border: 'C4B5FD' }
  },
  {
    match: ['EDUCACION', 'LICENCIATURA'],
    palette: { accent: '059669', tint: 'D1FAE5', text: '065F46', border: '6EE7B7' }
  },
  {
    match: ['SALUD', 'FISIOTERAPIA', 'PSICOLOG'],
    palette: { accent: 'E11D48', tint: 'FFE4E6', text: '9F1239', border: 'FDA4AF' }
  },
  {
    match: ['INGENIER'],
    palette: { accent: '0891B2', tint: 'CFFAFE', text: '155E75', border: '67E8F9' }
  }
];

const DEFAULT_FACULTY_PALETTE = {
  accent: '475569',
  tint: 'F1F5F9',
  text: '1E293B',
  border: 'CBD5E1'
};

/**
 * Formats an academic period code (e.g. "2026-1" -> "2026-I", "2026-2" -> "2026-II").
 */
export const formatAcademicPeriod = (period) => String(period || '')
  .trim()
  .toUpperCase()
  .replace(/-1$/, '-I')
  .replace(/-2$/, '-II');

/**
 * Maps a faculty name to a 6-character RGB hex palette matching the dashboard UI.
 */
export const getFacultyExcelPalette = (facName) => {
  const normalized = String(facName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  const found = FACULTY_PALETTES.find((entry) => entry.match.some((kw) => normalized.includes(kw)));
  return found ? found.palette : DEFAULT_FACULTY_PALETTE;
};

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

const buildFilterMetadata = (filters = {}, generatedAt = new Date()) => {
  const anios = sanitizeFilterValues(filters.anios);
  const periodos = sanitizeFilterValues(filters.periodos).map(formatAcademicPeriod);
  const programas = sanitizeFilterValues(filters.programas);

  const aniosText = anios.length ? anios.join(', ') : 'Todos';
  const periodosText = periodos.length ? periodos.join(', ') : 'Todos';
  const programasText = programas.length
    ? (programas.length <= 4 ? programas.join(', ') : `${programas.slice(0, 3).join(', ')} (+${programas.length - 3} más)`)
    : 'Todos';

  const dateFormatted = generatedAt.toLocaleString('es-CO');
  const metadataLine = `Filtros aplicados: Años: ${aniosText} | Períodos: ${periodosText} | Programas: ${programasText}   ·   Generado: ${dateFormatted}`;

  const tagParts = [];
  if (anios.length) tagParts.push(anios.slice(0, 2).join('-'));
  if (periodos.length) tagParts.push(periodos.slice(0, 2).join('-'));
  if (programas.length && !anios.length && !periodos.length) {
    tagParts.push(programas.length === 1 ? programas[0] : `${programas.length}_programas`);
  }

  const rawTag = tagParts.join('_')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);

  return { metadataLine, filterTag: rawTag };
};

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
  { hpt: 8 },
  { hpt: 28 }
];

const buildSummaryHeaderStyle = (isFirstCol = false) => ({
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
  fill: solidFill(NAVY_PRIMARY),
  alignment: {
    horizontal: isFirstCol ? 'left' : 'center',
    vertical: 'center',
    wrapText: true,
    ...(isFirstCol ? { indent: 1 } : {})
  },
  border: {
    top: { style: 'thin', color: { rgb: NAVY_PRIMARY } },
    bottom: { style: 'medium', color: { rgb: isFirstCol ? BLUE_ACCENT : SKY_ACCENT } },
    left: { style: 'thin', color: { rgb: isFirstCol ? NAVY_PRIMARY : HEADER_BORDER_COLOR } },
    right: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } }
  }
});

const buildPeriodHeaderStyle = () => ({
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
  fill: solidFill(NAVY_SECONDARY),
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: {
    top: { style: 'thin', color: { rgb: NAVY_SECONDARY } },
    bottom: { style: 'medium', color: { rgb: BLUE_ACCENT } },
    left: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } },
    right: { style: 'thin', color: { rgb: HEADER_BORDER_COLOR } }
  }
});

const buildTotalCellStyle = ({ align = 'right', fillRgb = 'DBEAFE', isFirst = false, isLast = false, fontSize = 11 } = {}) => ({
  font: { name: 'Calibri', sz: fontSize, bold: true, color: { rgb: NAVY_PRIMARY } },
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

const buildMatrixSheet = ({
  facList,
  activePeriods,
  formattedPeriods,
  periodGrandTotals,
  grandTotal,
  metadataLine,
  kpiLine
}) => {
  const periodCount = activePeriods.length;
  const totalColIdx = periodCount + 1;
  const avgColIdx = periodCount + 2;
  const shareTotalColIdx = periodCount + 3;
  const shareFacColIdx = periodCount + 4;
  const colCount = periodCount + 5;
  const lastColIdx = colCount - 1;

  const firstPeriodCol = XLSXStyle.utils.encode_col(1);
  const lastPeriodCol = XLSXStyle.utils.encode_col(periodCount);
  const totalCol = XLSXStyle.utils.encode_col(totalColIdx);

  const headerLabels = [
    'FACULTAD / PROGRAMA ACADÉMICO',
    ...formattedPeriods,
    'TOTAL ACUMULADO',
    'PROM. / PERÍODO',
    '% PART. TOTAL',
    '% EN FACULTAD'
  ];

  const headerRow = headerLabels.map((label, cIdx) => {
    if (cIdx === 0) return makeCell(label, buildSummaryHeaderStyle(true));
    if (cIdx <= periodCount) return makeCell(label, buildPeriodHeaderStyle());
    return makeCell(label, buildSummaryHeaderStyle(false));
  });

  // Pre-calculate exact 1-based Excel row numbers for formulas
  let cursorRow = 7; // Row 6 (0-based) is Excel row 7
  const facultyLayout = facList.map((fac) => {
    const facExcelRow = cursorRow;
    cursorRow += 1;
    const progCount = fac.programas.length;
    const firstProgExcelRow = progCount > 0 ? cursorRow : null;
    const lastProgExcelRow = progCount > 0 ? cursorRow + progCount - 1 : null;
    cursorRow += progCount;
    return { fac, facExcelRow, firstProgExcelRow, lastProgExcelRow };
  });
  const grandTotalExcelRow = cursorRow;
  const facExcelRows = facultyLayout.map((item) => item.facExcelRow);

  const aoa = [
    ...buildBannerRows({
      subtitle: 'MATRICULADOS POR PERÍODO ACADÉMICO — DESGLOSE POR FACULTAD Y PROGRAMA',
      metadataLine,
      kpiLine,
      colCount
    }),
    headerRow
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS];
  let maxLabelLength = 42;

  facultyLayout.forEach(({ fac, facExcelRow, firstProgExcelRow, lastProgExcelRow }) => {
    const palette = getFacultyExcelPalette(fac.name);
    const facLabel = `${String(fac.name || '').toUpperCase()}  (${fac.programas.length} prog.)`;
    maxLabelLength = Math.max(maxLabelLength, facLabel.length);

    const facBorder = {
      top: { style: 'thin', color: { rgb: palette.border } },
      bottom: { style: 'thin', color: { rgb: palette.border } },
      left: { style: 'thin', color: { rgb: palette.border } },
      right: { style: 'thin', color: { rgb: palette.border } }
    };

    const facLabelStyle = {
      font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: palette.text } },
      fill: solidFill(palette.tint),
      alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
      border: {
        ...facBorder,
        left: { style: 'medium', color: { rgb: palette.accent } }
      }
    };

    const facPeriodsWithData = activePeriods.filter((p) => Number(fac.periodTotals?.[p] || 0) > 0).length;
    const facAvg = facPeriodsWithData > 0 ? Number(fac.total || 0) / facPeriodsWithData : 0;

    const facRow = [makeCell(facLabel, facLabelStyle)];

    activePeriods.forEach((p, idx) => {
      const colLtr = XLSXStyle.utils.encode_col(idx + 1);
      const val = Number(fac.periodTotals?.[p] || 0);
      const cellStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: val > 0 ? palette.text : '94A3B8' } },
        fill: solidFill(palette.tint),
        alignment: { horizontal: 'right', vertical: 'center' },
        border: facBorder
      };
      const formula = firstProgExcelRow
        ? `SUM(${colLtr}${firstProgExcelRow}:${colLtr}${lastProgExcelRow})`
        : null;
      facRow.push(makeCell(val, cellStyle, { formula, numFmt: NUM_FMT_PERIOD }));
    });

    facRow.push(
      makeCell(
        Number(fac.total || 0),
        {
          font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '0F172A' } },
          fill: solidFill(palette.tint),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: facBorder
        },
        { formula: `SUM(${firstPeriodCol}${facExcelRow}:${lastPeriodCol}${facExcelRow})`, numFmt: NUM_FMT_INT }
      ),
      makeCell(
        facAvg,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '334155' } },
          fill: solidFill(palette.tint),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: facBorder
        },
        { numFmt: NUM_FMT_AVG }
      ),
      makeCell(
        grandTotal > 0 ? Number(fac.total || 0) / grandTotal : 0,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: palette.text } },
          fill: solidFill(palette.tint),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: facBorder
        },
        { formula: `IFERROR(${totalCol}${facExcelRow}/$${totalCol}$${grandTotalExcelRow},0)`, numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        1,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: palette.text } },
          fill: solidFill(palette.tint),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: facBorder
        },
        { numFmt: NUM_FMT_PCT }
      )
    );

    aoa.push(facRow);
    rowMeta.push({ hpt: 23 });

    fac.programas.forEach((prog, progIdx) => {
      const progExcelRow = facExcelRow + 1 + progIdx;
      const rowBg = progIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
      const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');
      maxLabelLength = Math.max(maxLabelLength, String(prog.name || '').length + 4);

      const progPeriodsWithData = activePeriods.filter((p) => Number(prog.periodTotals?.[p] || 0) > 0).length;
      const progAvg = progPeriodsWithData > 0 ? Number(prog.total || 0) / progPeriodsWithData : 0;

      const progRow = [
        makeCell(prog.name, {
          font: { name: 'Calibri', sz: 9.5, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'left', vertical: 'center', indent: 2, wrapText: true },
          border: {
            ...gridBorder,
            left: { style: 'thin', color: { rgb: palette.border } }
          }
        })
      ];

      activePeriods.forEach((p) => {
        const val = Number(prog.periodTotals?.[p] || 0);
        progRow.push(
          makeCell(
            val,
            {
              font: { name: 'Calibri', sz: 9.5, color: { rgb: val > 0 ? '334155' : '94A3B8' } },
              fill: solidFill(rowBg),
              alignment: { horizontal: 'right', vertical: 'center' },
              border: gridBorder
            },
            { numFmt: NUM_FMT_PERIOD }
          )
        );
      });

      progRow.push(
        makeCell(
          Number(prog.total || 0),
          {
            font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
            fill: solidFill('F1F5F9'),
            alignment: { horizontal: 'right', vertical: 'center' },
            border: gridBorder
          },
          { formula: `SUM(${firstPeriodCol}${progExcelRow}:${lastPeriodCol}${progExcelRow})`, numFmt: NUM_FMT_INT }
        ),
        makeCell(
          progAvg,
          {
            font: { name: 'Calibri', sz: 9.5, color: { rgb: '475569' } },
            fill: solidFill(rowBg),
            alignment: { horizontal: 'right', vertical: 'center' },
            border: gridBorder
          },
          { numFmt: NUM_FMT_AVG }
        ),
        makeCell(
          grandTotal > 0 ? Number(prog.total || 0) / grandTotal : 0,
          {
            font: { name: 'Calibri', sz: 9.5, color: { rgb: '475569' } },
            fill: solidFill(rowBg),
            alignment: { horizontal: 'right', vertical: 'center' },
            border: gridBorder
          },
          { formula: `IFERROR(${totalCol}${progExcelRow}/$${totalCol}$${grandTotalExcelRow},0)`, numFmt: NUM_FMT_PCT }
        ),
        makeCell(
          fac.total > 0 ? Number(prog.total || 0) / fac.total : 0,
          {
            font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: palette.text } },
            fill: solidFill(rowBg),
            alignment: { horizontal: 'right', vertical: 'center' },
            border: gridBorder
          },
          { formula: `IFERROR(${totalCol}${progExcelRow}/$${totalCol}$${facExcelRow},0)`, numFmt: NUM_FMT_PCT }
        )
      );

      aoa.push(progRow);
      rowMeta.push({ hpt: 19, level: 1 });
    });
  });

  // Grand total row
  const grandTotalRow = [
    makeCell('TOTAL GENERAL INSTITUCIONAL', buildTotalCellStyle({ align: 'left', isFirst: true }))
  ];

  activePeriods.forEach((p, idx) => {
    const colLtr = XLSXStyle.utils.encode_col(idx + 1);
    const val = Number(periodGrandTotals[p] || 0);
    const sumFormula = facExcelRows.map((r) => `${colLtr}${r}`).join('+');
    grandTotalRow.push(
      makeCell(val, buildTotalCellStyle(), { formula: sumFormula, numFmt: NUM_FMT_PERIOD })
    );
  });

  grandTotalRow.push(
    makeCell(
      grandTotal,
      buildTotalCellStyle({ fillRgb: 'BFDBFE' }),
      { formula: `SUM(${firstPeriodCol}${grandTotalExcelRow}:${lastPeriodCol}${grandTotalExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      periodCount > 0 ? grandTotal / periodCount : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(${totalCol}${grandTotalExcelRow}/${periodCount},0)`, numFmt: NUM_FMT_AVG }
    ),
    makeCell(1, buildTotalCellStyle(), { numFmt: NUM_FMT_PCT }),
    makeCell(1, buildTotalCellStyle({ isLast: true }), { numFmt: NUM_FMT_PCT })
  );

  aoa.push(grandTotalRow);
  rowMeta.push({ hpt: 26 });

  // Spacer + explanatory note
  const noteRowIdx = aoa.length + 1;
  const noteStyle = {
    font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '475569' } },
    fill: solidFill('F8FAFC'),
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true }
  };
  aoa.push([]);
  rowMeta.push({ hpt: 8 });
  aoa.push(
    makeMergedBannerRow(
      'Nota: "-" representa 0 matriculados en el período. "% Part. Total" mide el peso sobre el total institucional y "% En Facultad" el peso dentro de su facultad. Usa los botones [+] / [-] del margen izquierdo en Excel para expandir o contraer los programas.',
      colCount,
      noteStyle
    )
  );
  rowMeta.push({ hpt: 22 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [
    ...buildBannerMerges(lastColIdx),
    { s: { r: noteRowIdx, c: 0 }, e: { r: noteRowIdx, c: lastColIdx } }
  ];
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: Math.min(60, Math.max(44, maxLabelLength + 6)) },
    ...activePeriods.map(() => ({ wch: 11.5 })),
    { wch: 16 },
    { wch: 15 },
    { wch: 14.5 },
    { wch: 14.5 }
  ];

  // Unused columns referenced for clarity
  void shareTotalColIdx;
  void shareFacColIdx;
  void avgColIdx;

  return ws;
};

const buildFacultySummarySheet = ({
  facList,
  activePeriods,
  formattedPeriods,
  periodGrandTotals,
  grandTotal,
  totalPrograms,
  metadataLine,
  kpiLine
}) => {
  const periodCount = activePeriods.length;
  const progCountColIdx = 2;
  const firstPeriodColIdx = 3;
  const totalColIdx = 3 + periodCount;
  const colCount = periodCount + 6;
  const lastColIdx = colCount - 1;
  const lastColLetter = XLSXStyle.utils.encode_col(lastColIdx);

  const progCountCol = XLSXStyle.utils.encode_col(progCountColIdx);
  const firstPeriodCol = XLSXStyle.utils.encode_col(firstPeriodColIdx);
  const lastPeriodCol = XLSXStyle.utils.encode_col(firstPeriodColIdx + periodCount - 1);
  const totalCol = XLSXStyle.utils.encode_col(totalColIdx);

  const headerLabels = [
    '#',
    'FACULTAD',
    'PROGRAMAS',
    ...formattedPeriods,
    'TOTAL ACUMULADO',
    'PROM. / PERÍODO',
    '% PARTICIPACIÓN'
  ];

  const headerRow = headerLabels.map((label, cIdx) => {
    if (cIdx === 1) return makeCell(label, buildSummaryHeaderStyle(true));
    if (cIdx >= firstPeriodColIdx && cIdx < totalColIdx) return makeCell(label, buildPeriodHeaderStyle());
    return makeCell(label, buildSummaryHeaderStyle(false));
  });

  const aoa = [
    ...buildBannerRows({
      subtitle: 'RESUMEN EJECUTIVO DE MATRICULADOS POR FACULTAD',
      metadataLine,
      kpiLine,
      colCount
    }),
    headerRow
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS];
  const firstDataExcelRow = 7;
  const lastDataExcelRow = firstDataExcelRow + facList.length - 1;
  const totalExcelRow = lastDataExcelRow + 1;

  let maxFacLen = 36;

  facList.forEach((fac, idx) => {
    const excelRow = firstDataExcelRow + idx;
    const palette = getFacultyExcelPalette(fac.name);
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');
    const facUpper = String(fac.name || '').toUpperCase();
    maxFacLen = Math.max(maxFacLen, facUpper.length);

    const periodsWithData = activePeriods.filter((p) => Number(fac.periodTotals?.[p] || 0) > 0).length;
    const avgVal = periodsWithData > 0 ? Number(fac.total || 0) / periodsWithData : 0;

    const row = [
      makeCell(idx + 1, {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '475569' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(facUpper, {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: palette.text } },
        fill: solidFill(palette.tint),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: {
          ...uniformBorder(palette.border, 'thin'),
          left: { style: 'medium', color: { rgb: palette.accent } }
        }
      }),
      makeCell(
        fac.programas.length,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'center', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_INT }
      )
    ];

    activePeriods.forEach((p) => {
      const val = Number(fac.periodTotals?.[p] || 0);
      row.push(
        makeCell(
          val,
          {
            font: { name: 'Calibri', sz: 10, color: { rgb: val > 0 ? '1E293B' : '94A3B8' } },
            fill: solidFill(rowBg),
            alignment: { horizontal: 'right', vertical: 'center' },
            border: gridBorder
          },
          { numFmt: NUM_FMT_PERIOD }
        )
      );
    });

    row.push(
      makeCell(
        Number(fac.total || 0),
        {
          font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '0F172A' } },
          fill: solidFill('F1F5F9'),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `SUM(${firstPeriodCol}${excelRow}:${lastPeriodCol}${excelRow})`, numFmt: NUM_FMT_INT }
      ),
      makeCell(
        avgVal,
        {
          font: { name: 'Calibri', sz: 9.5, color: { rgb: '475569' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_AVG }
      ),
      makeCell(
        grandTotal > 0 ? Number(fac.total || 0) / grandTotal : 0,
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: palette.text } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(${totalCol}${excelRow}/$${totalCol}$${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
      )
    );

    aoa.push(row);
    rowMeta.push({ hpt: 22 });
  });

  // Total row
  const totalRow = [
    makeCell('', buildTotalCellStyle({ align: 'center', isFirst: true })),
    makeCell('TOTAL GENERAL INSTITUCIONAL', buildTotalCellStyle({ align: 'left' })),
    makeCell(
      totalPrograms,
      buildTotalCellStyle({ align: 'center' }),
      { formula: `SUM(${progCountCol}${firstDataExcelRow}:${progCountCol}${lastDataExcelRow})`, numFmt: NUM_FMT_INT }
    )
  ];

  activePeriods.forEach((p, idx) => {
    const colLtr = XLSXStyle.utils.encode_col(firstPeriodColIdx + idx);
    const val = Number(periodGrandTotals[p] || 0);
    totalRow.push(
      makeCell(
        val,
        buildTotalCellStyle(),
        { formula: `SUM(${colLtr}${firstDataExcelRow}:${colLtr}${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }
      )
    );
  });

  totalRow.push(
    makeCell(
      grandTotal,
      buildTotalCellStyle({ fillRgb: 'BFDBFE' }),
      { formula: `SUM(${firstPeriodCol}${totalExcelRow}:${lastPeriodCol}${totalExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      periodCount > 0 ? grandTotal / periodCount : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(${totalCol}${totalExcelRow}/${periodCount},0)`, numFmt: NUM_FMT_AVG }
    ),
    makeCell(1, buildTotalCellStyle({ isLast: true }), { numFmt: NUM_FMT_PCT })
  );

  aoa.push(totalRow);
  rowMeta.push({ hpt: 26 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = buildBannerMerges(lastColIdx);
  ws['!autofilter'] = { ref: `A6:${lastColLetter}${lastDataExcelRow}` };
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: 6 },
    { wch: Math.min(48, Math.max(34, maxFacLen + 4)) },
    { wch: 12 },
    ...activePeriods.map(() => ({ wch: 11.5 })),
    { wch: 16 },
    { wch: 15 },
    { wch: 15 }
  ];

  return ws;
};

const buildProgramDetailSheet = ({
  facList,
  activePeriods,
  formattedPeriods,
  periodGrandTotals,
  grandTotal,
  metadataLine,
  kpiLine
}) => {
  const flatPrograms = [];
  facList.forEach((fac) => {
    const palette = getFacultyExcelPalette(fac.name);
    const facUpper = String(fac.name || '').toUpperCase();
    fac.programas.forEach((prog) => {
      flatPrograms.push({
        facName: facUpper,
        facTotal: Number(fac.total || 0),
        palette,
        prog
      });
    });
  });

  flatPrograms.sort((a, b) => (
    (Number(b.prog.total || 0) - Number(a.prog.total || 0))
    || String(a.prog.name || '').localeCompare(String(b.prog.name || ''), 'es')
  ));

  const periodCount = activePeriods.length;
  const firstPeriodColIdx = 3;
  const totalColIdx = 3 + periodCount;
  const colCount = periodCount + 7;
  const lastColIdx = colCount - 1;
  const lastColLetter = XLSXStyle.utils.encode_col(lastColIdx);

  const firstPeriodCol = XLSXStyle.utils.encode_col(firstPeriodColIdx);
  const lastPeriodCol = XLSXStyle.utils.encode_col(firstPeriodColIdx + periodCount - 1);
  const totalCol = XLSXStyle.utils.encode_col(totalColIdx);

  const headerLabels = [
    '#',
    'FACULTAD',
    'PROGRAMA ACADÉMICO',
    ...formattedPeriods,
    'TOTAL ACUMULADO',
    'PROM. / PERÍODO',
    '% EN FACULTAD',
    '% PART. TOTAL'
  ];

  const headerRow = headerLabels.map((label, cIdx) => {
    if (cIdx === 1 || cIdx === 2) return makeCell(label, buildSummaryHeaderStyle(cIdx === 1));
    if (cIdx >= firstPeriodColIdx && cIdx < totalColIdx) return makeCell(label, buildPeriodHeaderStyle());
    return makeCell(label, buildSummaryHeaderStyle(false));
  });

  const aoa = [
    ...buildBannerRows({
      subtitle: 'DETALLE CONSOLIDADO DE MATRICULADOS POR PROGRAMA ACADÉMICO',
      metadataLine,
      kpiLine,
      colCount
    }),
    headerRow
  ];

  const rowMeta = [...BANNER_ROW_HEIGHTS];
  const firstDataExcelRow = 7;
  const lastDataExcelRow = firstDataExcelRow + flatPrograms.length - 1;
  const totalExcelRow = lastDataExcelRow + 1;

  let maxFacLen = 30;
  let maxProgLen = 38;

  flatPrograms.forEach((item, idx) => {
    const excelRow = firstDataExcelRow + idx;
    const rowBg = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const gridBorder = uniformBorder(THIN_GRID_COLOR, 'thin');
    maxFacLen = Math.max(maxFacLen, item.facName.length);
    maxProgLen = Math.max(maxProgLen, String(item.prog.name || '').length);

    const periodsWithData = activePeriods.filter((p) => Number(item.prog.periodTotals?.[p] || 0) > 0).length;
    const avgVal = periodsWithData > 0 ? Number(item.prog.total || 0) / periodsWithData : 0;

    const row = [
      makeCell(idx + 1, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '64748B' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'center', vertical: 'center' },
        border: gridBorder
      }),
      makeCell(item.facName, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: item.palette.text } },
        fill: solidFill(item.palette.tint),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: {
          ...uniformBorder(item.palette.border, 'thin'),
          left: { style: 'medium', color: { rgb: item.palette.accent } }
        }
      }),
      makeCell(item.prog.name, {
        font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '0F172A' } },
        fill: solidFill(rowBg),
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: gridBorder
      })
    ];

    activePeriods.forEach((p) => {
      const val = Number(item.prog.periodTotals?.[p] || 0);
      row.push(
        makeCell(
          val,
          {
            font: { name: 'Calibri', sz: 9.5, color: { rgb: val > 0 ? '334155' : '94A3B8' } },
            fill: solidFill(rowBg),
            alignment: { horizontal: 'right', vertical: 'center' },
            border: gridBorder
          },
          { numFmt: NUM_FMT_PERIOD }
        )
      );
    });

    row.push(
      makeCell(
        Number(item.prog.total || 0),
        {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
          fill: solidFill('F1F5F9'),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `SUM(${firstPeriodCol}${excelRow}:${lastPeriodCol}${excelRow})`, numFmt: NUM_FMT_INT }
      ),
      makeCell(
        avgVal,
        {
          font: { name: 'Calibri', sz: 9.5, color: { rgb: '475569' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_AVG }
      ),
      makeCell(
        item.facTotal > 0 ? Number(item.prog.total || 0) / item.facTotal : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: item.palette.text } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { numFmt: NUM_FMT_PCT }
      ),
      makeCell(
        grandTotal > 0 ? Number(item.prog.total || 0) / grandTotal : 0,
        {
          font: { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '1E293B' } },
          fill: solidFill(rowBg),
          alignment: { horizontal: 'right', vertical: 'center' },
          border: gridBorder
        },
        { formula: `IFERROR(${totalCol}${excelRow}/$${totalCol}$${totalExcelRow},0)`, numFmt: NUM_FMT_PCT }
      )
    );

    aoa.push(row);
    rowMeta.push({ hpt: 20 });
  });

  // Total row
  const totalRow = [
    makeCell('', buildTotalCellStyle({ align: 'center', isFirst: true })),
    makeCell('TOTAL GENERAL INSTITUCIONAL', buildTotalCellStyle({ align: 'left' })),
    makeCell(`${flatPrograms.length} programas`, buildTotalCellStyle({ align: 'left', fontSize: 10 }))
  ];

  activePeriods.forEach((p, idx) => {
    const colLtr = XLSXStyle.utils.encode_col(firstPeriodColIdx + idx);
    const val = Number(periodGrandTotals[p] || 0);
    totalRow.push(
      makeCell(
        val,
        buildTotalCellStyle(),
        { formula: `SUM(${colLtr}${firstDataExcelRow}:${colLtr}${lastDataExcelRow})`, numFmt: NUM_FMT_PERIOD }
      )
    );
  });

  totalRow.push(
    makeCell(
      grandTotal,
      buildTotalCellStyle({ fillRgb: 'BFDBFE' }),
      { formula: `SUM(${firstPeriodCol}${totalExcelRow}:${lastPeriodCol}${totalExcelRow})`, numFmt: NUM_FMT_INT }
    ),
    makeCell(
      periodCount > 0 ? grandTotal / periodCount : 0,
      buildTotalCellStyle(),
      { formula: `IFERROR(${totalCol}${totalExcelRow}/${periodCount},0)`, numFmt: NUM_FMT_AVG }
    ),
    makeCell('', buildTotalCellStyle({ align: 'center' })),
    makeCell(1, buildTotalCellStyle({ isLast: true }), { numFmt: NUM_FMT_PCT })
  );

  aoa.push(totalRow);
  rowMeta.push({ hpt: 26 });

  const ws = XLSXStyle.utils.aoa_to_sheet(aoa);
  ws['!merges'] = buildBannerMerges(lastColIdx);
  if (flatPrograms.length > 0) {
    ws['!autofilter'] = { ref: `A6:${lastColLetter}${lastDataExcelRow}` };
  }
  ws['!rows'] = rowMeta;
  ws['!cols'] = [
    { wch: 6 },
    { wch: Math.min(42, Math.max(28, maxFacLen + 4)) },
    { wch: Math.min(54, Math.max(36, maxProgLen + 4)) },
    ...activePeriods.map(() => ({ wch: 11.5 })),
    { wch: 16 },
    { wch: 15 },
    { wch: 14.5 },
    { wch: 14.5 }
  ];

  return ws;
};

/**
 * Builds a professionally styled 3-sheet Excel workbook for the "Matriculados por período" table.
 */
export const buildMatriculadosExcelWorkbook = ({
  facList = [],
  activePeriods = [],
  filters = {},
  generatedAt = new Date()
} = {}) => {
  if (!Array.isArray(facList) || facList.length === 0 || !Array.isArray(activePeriods) || activePeriods.length === 0) {
    throw new Error('No hay datos de matriculados para exportar');
  }

  const periodGrandTotals = {};
  activePeriods.forEach((p) => {
    periodGrandTotals[p] = facList.reduce((acc, fac) => acc + Number(fac.periodTotals?.[p] || 0), 0);
  });

  const grandTotal = facList.reduce((acc, fac) => acc + Number(fac.total || 0), 0);
  const totalPrograms = facList.reduce((acc, fac) => acc + (Array.isArray(fac.programas) ? fac.programas.length : 0), 0);
  const formattedPeriods = activePeriods.map(formatAcademicPeriod);
  const newestPeriod = formattedPeriods[0];
  const oldestPeriod = formattedPeriods[formattedPeriods.length - 1];
  const latestTotal = periodGrandTotals[activePeriods[0]] || 0;
  const periodRangeText = activePeriods.length === 1 ? newestPeriod : `${oldestPeriod} a ${newestPeriod}`;

  const { metadataLine, filterTag } = buildFilterMetadata(filters, generatedAt);
  const kpiLine = [
    `Total acumulado: ${NUMBER_FORMATTER.format(grandTotal)}`,
    `Períodos: ${activePeriods.length} (${periodRangeText})`,
    `Facultades: ${facList.length}`,
    `Programas: ${totalPrograms}`,
    `Último período (${newestPeriod}): ${NUMBER_FORMATTER.format(latestTotal)}`
  ].join('   |   ');

  const sharedInput = {
    facList,
    activePeriods,
    formattedPeriods,
    periodGrandTotals,
    grandTotal,
    totalPrograms,
    metadataLine,
    kpiLine
  };

  const workbook = XLSXStyle.utils.book_new();
  XLSXStyle.utils.book_append_sheet(workbook, buildMatrixSheet(sharedInput), 'Matriculados por Período');
  XLSXStyle.utils.book_append_sheet(workbook, buildFacultySummarySheet(sharedInput), 'Resumen por Facultad');
  XLSXStyle.utils.book_append_sheet(workbook, buildProgramDetailSheet(sharedInput), 'Detalle por Programa');

  const yyyy = generatedAt.getFullYear();
  const mm = String(generatedAt.getMonth() + 1).padStart(2, '0');
  const dd = String(generatedAt.getDate()).padStart(2, '0');
  const dateTag = `${yyyy}-${mm}-${dd}`;
  const filename = filterTag
    ? `matriculados_por_periodo_${filterTag}_${dateTag}.xlsx`
    : `matriculados_por_periodo_${dateTag}.xlsx`;

  return {
    workbook,
    filename,
    summary: {
      grandTotal,
      faculties: facList.length,
      programs: totalPrograms,
      periods: activePeriods.length
    }
  };
};

/**
 * Generates and triggers the download of the styled Excel workbook.
 */
export const exportMatriculadosTableExcel = (params = {}) => {
  const { facList = [], activePeriods = [] } = params;
  if (!Array.isArray(facList) || facList.length === 0 || !Array.isArray(activePeriods) || activePeriods.length === 0) {
    return false;
  }
  const { workbook, filename, summary } = buildMatriculadosExcelWorkbook(params);
  XLSXStyle.writeFile(workbook, filename);
  return { filename, summary };
};
