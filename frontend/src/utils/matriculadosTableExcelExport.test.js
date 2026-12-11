import XLSXStyle from 'xlsx-js-style';
import {
  formatAcademicPeriod,
  getFacultyExcelPalette,
  buildMatriculadosExcelWorkbook,
  exportMatriculadosTableExcel
} from './matriculadosTableExcelExport';

const buildSampleData = () => {
  const activePeriods = ['2026-2', '2026-1', '2025-2'];
  const facList = [
    {
      name: 'Ciencias Administrativas y Contables',
      total: 3000,
      periodTotals: { '2026-2': 1104, '2026-1': 1011, '2025-2': 885 },
      programas: [
        {
          name: 'Administración de Empresas',
          total: 1800,
          periodTotals: { '2026-2': 650, '2026-1': 600, '2025-2': 550 }
        },
        {
          name: 'Contaduría Pública',
          total: 1200,
          periodTotals: { '2026-2': 454, '2026-1': 411, '2025-2': 335 }
        }
      ]
    },
    {
      name: 'Ingeniería',
      total: 1850,
      periodTotals: { '2026-2': 1014, '2026-1': 836, '2025-2': 0 },
      programas: [
        {
          name: 'Ingeniería de Sistemas',
          total: 1250,
          periodTotals: { '2026-2': 700, '2026-1': 550, '2025-2': 0 }
        },
        {
          name: 'Ingeniería Electrónica',
          total: 600,
          periodTotals: { '2026-2': 314, '2026-1': 286, '2025-2': 0 }
        }
      ]
    }
  ];

  return { facList, activePeriods };
};

describe('matriculadosTableExcelExport', () => {
  test('formats academic periods into Roman numeral semester notation', () => {
    expect(formatAcademicPeriod('2026-1')).toBe('2026-I');
    expect(formatAcademicPeriod('2026-2')).toBe('2026-II');
    expect(formatAcademicPeriod(' 2025-ii ')).toBe('2025-II');
  });

  test('returns matching institutional Excel color palettes per faculty and fallback', () => {
    expect(getFacultyExcelPalette('Arquitectura y Bellas Artes').accent).toBe('0284C7');
    expect(getFacultyExcelPalette('Ciencias Administrativas y Contables').accent).toBe('1D4ED8');
    expect(getFacultyExcelPalette('Ciencias Sociales y Humanas').accent).toBe('7C3AED');
    expect(getFacultyExcelPalette('Educación').accent).toBe('059669');
    expect(getFacultyExcelPalette('Ciencias de la Salud').accent).toBe('E11D48');
    expect(getFacultyExcelPalette('Ingeniería').accent).toBe('0891B2');
    expect(getFacultyExcelPalette('Otra Facultad Desconocida')).toEqual({
      accent: '475569',
      tint: 'F1F5F9',
      text: '1E293B',
      border: 'CBD5E1'
    });
  });

  test('validates empty data gracefully', () => {
    expect(() => buildMatriculadosExcelWorkbook({ facList: [], activePeriods: [] })).toThrow();
    expect(exportMatriculadosTableExcel({ facList: [], activePeriods: [] })).toBe(false);
  });

  test('generates a styled 3-sheet workbook that round-trips cleanly with formulas, outline levels, autofilters, and formats', () => {
    const { facList, activePeriods } = buildSampleData();
    const fixedDate = new Date(2026, 11, 11, 14, 30, 0);

    const { workbook, filename, summary } = buildMatriculadosExcelWorkbook({
      facList,
      activePeriods,
      filters: {
        anios: ['__NONE__', '2026', '2025'],
        periodos: ['__NONE__'],
        programas: ['__NONE__']
      },
      generatedAt: fixedDate
    });

    expect(filename).toBe('matriculados_por_periodo_2026_2025_2026-12-11.xlsx');
    expect(summary).toEqual({
      grandTotal: 4850,
      faculties: 2,
      programs: 4,
      periods: 3
    });

    const buffer = XLSXStyle.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = XLSXStyle.read(buffer, {
      type: 'buffer',
      cellStyles: true,
      cellFormula: true,
      cellNF: true
    });

    expect(parsed.SheetNames).toEqual([
      'Matriculados por Período',
      'Resumen por Facultad',
      'Detalle por Programa'
    ]);

    // Sheet 1: Matriculados por Período
    const matrixSheet = parsed.Sheets['Matriculados por Período'];
    expect(matrixSheet.A1.v).toBe('UNIVERSIDAD CESMAG — SISTEMA INTEGRADO DE GESTIÓN (SIAC)');
    expect(matrixSheet.A1.s.fgColor.rgb).toBe('0F2F57');

    // Filter metadata must sanitize __NONE__
    expect(matrixSheet.A3.v).toContain('Años: 2026, 2025');
    expect(matrixSheet.A3.v).toContain('Períodos: Todos');
    expect(matrixSheet.A3.v).toContain('Programas: Todos');
    expect(matrixSheet.A3.v).not.toContain('__NONE__');

    // Column headers on row 6 (index 5)
    expect(matrixSheet.A6.v).toBe('FACULTAD / PROGRAMA ACADÉMICO');
    expect(matrixSheet.A6.s.fgColor.rgb).toBe('0F2F57');
    expect(matrixSheet.B6.v).toBe('2026-II');
    expect(matrixSheet.B6.s.fgColor.rgb).toBe('153E69');
    expect(matrixSheet.E6.v).toBe('TOTAL ACUMULADO');
    expect(matrixSheet.E6.s.fgColor.rgb).toBe('0F2F57');

    // Faculty 1 row is row 7: tint DBEAFE, programs at rows 8-9 with outline level 1
    expect(matrixSheet.A7.v).toContain('CIENCIAS ADMINISTRATIVAS Y CONTABLES');
    expect(matrixSheet.A7.s.fgColor.rgb).toBe('DBEAFE');
    expect(matrixSheet.B7.f).toBe('SUM(B8:B9)');
    expect(matrixSheet.B7.f.startsWith('=')).toBe(false);
    expect(matrixSheet.B7.v).toBe(1104);
    expect(matrixSheet.E7.f).toBe('SUM(B7:D7)');
    expect(matrixSheet.E7.v).toBe(3000);
    expect(matrixSheet.E7.z).toBe('#,##0');
    expect(matrixSheet.G7.f).toBe('IFERROR(E7/$E$13,0)');
    expect(matrixSheet.G7.z).toBe('0.0%');

    // Program rows outline level 1
    expect(matrixSheet['!rows'][7].level).toBe(1);
    expect(matrixSheet['!rows'][8].level).toBe(1);
    expect(matrixSheet['!rows'][6].level).toBeUndefined();

    // Zero count cell format preserves dash display for empty periods (Ingenieria 2025-II at D10..D12)
    expect(matrixSheet.D11.v).toBe(0);
    expect(matrixSheet.D11.z).toBe('#,##0;-#,##0;"-"');

    // Grand total row is row 13
    expect(matrixSheet.A13.v).toBe('TOTAL GENERAL INSTITUCIONAL');
    expect(matrixSheet.B13.f).toBe('B7+B10');
    expect(matrixSheet.B13.v).toBe(2118);
    expect(matrixSheet.E13.f).toBe('SUM(B13:D13)');
    expect(matrixSheet.E13.v).toBe(4850);

    // Sheet 2: Resumen por Facultad
    const facSheet = parsed.Sheets['Resumen por Facultad'];
    expect(facSheet['!autofilter']).toEqual({ ref: 'A6:I8' }); // Excludes row 9 (TOTAL GENERAL)
    expect(facSheet.B7.v).toBe('CIENCIAS ADMINISTRATIVAS Y CONTABLES');
    expect(facSheet.B7.s.fgColor.rgb).toBe('DBEAFE');
    expect(facSheet.G7.f).toBe('SUM(D7:F7)');
    expect(facSheet.G7.v).toBe(3000);
    expect(facSheet.I7.f).toBe('IFERROR(G7/$G$9,0)');
    expect(facSheet.B9.v).toBe('TOTAL GENERAL INSTITUCIONAL');
    expect(facSheet.G9.v).toBe(4850);

    // Sheet 3: Detalle por Programa
    const progSheet = parsed.Sheets['Detalle por Programa'];
    expect(progSheet['!autofilter']).toEqual({ ref: 'A6:J10' }); // Excludes row 11 (TOTAL GENERAL)
    // Sorted descending by total: Administración (1800), Ing Sistemas (1250), Contaduría (1200), Ing Electrónica (600)
    expect(progSheet.C7.v).toBe('Administración de Empresas');
    expect(progSheet.C8.v).toBe('Ingeniería de Sistemas');
    expect(progSheet.C9.v).toBe('Contaduría Pública');
    expect(progSheet.C10.v).toBe('Ingeniería Electrónica');
    expect(progSheet.G7.f).toBe('SUM(D7:F7)');
    expect(progSheet.G7.v).toBe(1800);
    expect(progSheet.J7.f).toBe('IFERROR(G7/$G$11,0)');
    expect(progSheet.B11.v).toBe('TOTAL GENERAL INSTITUCIONAL');
  });

  test('encodes Excel column letters accurately beyond 26 periods (AA, AB, AC...)', () => {
    const manyPeriods = Array.from({ length: 28 }, (_, idx) => {
      const year = 2026 - Math.floor(idx / 2);
      const sem = idx % 2 === 0 ? '2' : '1';
      return `${year}-${sem}`;
    });

    const periodTotals = {};
    manyPeriods.forEach((p) => { periodTotals[p] = 10; });

    const facList = [
      {
        name: 'Ingeniería',
        total: 280,
        periodTotals: { ...periodTotals },
        programas: [
          {
            name: 'Ingeniería Industrial',
            total: 280,
            periodTotals: { ...periodTotals }
          }
        ]
      }
    ];

    const { workbook } = buildMatriculadosExcelWorkbook({
      facList,
      activePeriods: manyPeriods
    });

    const buffer = XLSXStyle.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = XLSXStyle.read(buffer, { type: 'buffer', cellFormula: true });
    const matrixSheet = parsed.Sheets['Matriculados por Período'];

    // 1 label col (A) + 28 period cols (B..AC) => Total is col AD (index 29)
    expect(matrixSheet.AC6.v).toBe(formatAcademicPeriod(manyPeriods[27]));
    expect(matrixSheet.AD6.v).toBe('TOTAL ACUMULADO');
    expect(matrixSheet.AD7.f).toBe('SUM(B7:AC7)');
    expect(matrixSheet.AD7.v).toBe(280);
    expect(matrixSheet.AF7.f).toBe('IFERROR(AD7/$AD$9,0)');
  });

  test('exportMatriculadosTableExcel triggers XLSXStyle.writeFile with generated workbook and filename', () => {
    const writeSpy = jest.spyOn(XLSXStyle, 'writeFile').mockImplementation(() => {});
    const { facList, activePeriods } = buildSampleData();

    const result = exportMatriculadosTableExcel({
      facList,
      activePeriods,
      filters: { anios: [], periodos: [], programas: [] },
      generatedAt: new Date(2026, 11, 11, 10, 0, 0)
    });

    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy.mock.calls[0][1]).toBe('matriculados_por_periodo_2026-12-11.xlsx');
    expect(result.filename).toBe('matriculados_por_periodo_2026-12-11.xlsx');
    expect(result.summary.grandTotal).toBe(4850);

    writeSpy.mockRestore();
  });
});
