import XLSXStyle from 'xlsx-js-style';
import {
  resolveFlujoExportScope,
  buildFlujoIngresoExcelWorkbook,
  exportFlujoIngresoExcel
} from './flujoIngresoExcelExport';

const buildSampleDataset = () => {
  const periodRows = [
    { periodLabel: '2025-1', anio: 2025, inscritos: 1000, admitidos: 850, primerCurso: 700 },
    { periodLabel: '2025-2', anio: 2025, inscritos: 1200, admitidos: 1050, primerCurso: 900 },
    { periodLabel: '2026-1', anio: 2026, inscritos: 1400, admitidos: 1260, primerCurso: 1100 }
  ];

  const programSummaries = [
    {
      programa: 'DERECHO',
      facultad: 'Ciencias Sociales y Humanas',
      nivel: 'Pregrado',
      inscritos: 2000,
      admitidos: 1750,
      primerCurso: 1500
    },
    {
      programa: 'INGENIERÍA DE SISTEMAS',
      facultad: 'Ingeniería',
      nivel: 'Pregrado',
      inscritos: 1100,
      admitidos: 960,
      primerCurso: 820
    },
    {
      programa: 'ESPECIALIZACIÓN EN GERENCIA DE PROYECTOS',
      facultad: 'Ciencias Administrativas y Contables',
      nivel: 'Posgrado',
      inscritos: 500,
      admitidos: 450,
      primerCurso: 380
    }
  ];

  const detailRows = [
    {
      facultad: 'Ciencias Sociales y Humanas',
      nivel: 'Pregrado',
      programa: 'DERECHO',
      anio: 2026,
      periodo: '2026-1',
      inscritos: 800,
      admitidos: 720,
      primerCurso: 640
    },
    {
      facultad: 'Ingeniería',
      nivel: 'Pregrado',
      programa: 'INGENIERÍA DE SISTEMAS',
      anio: 2026,
      periodo: '2026-1',
      inscritos: 600,
      admitidos: 540,
      primerCurso: 460
    }
  ];

  return { periodRows, programSummaries, detailRows };
};

describe('flujoIngresoExcelExport', () => {
  test('resolves institutional, single-program, subset-of-programs, and sanitized scopes cleanly', () => {
    const allAuto = resolveFlujoExportScope({
      filters: {
        anios: ['2025', '2026'],
        periodos: ['2025-1', '2025-2', '2026-1'],
        programas: ['DERECHO', 'INGENIERÍA DE SISTEMAS', 'ADMINISTRACIÓN']
      },
      catalogCounts: { anios: 2, periodos: 3, programas: 3 }
    });
    expect(allAuto.scope).toBe('institucional');
    expect(allAuto.isInstitutional).toBe(true);
    expect(allAuto.aniosText).toBe('Todos');
    expect(allAuto.periodosText).toBe('Todos');
    expect(allAuto.programasText).toBe('Todos');

    const emptyFilters = resolveFlujoExportScope({ filters: {} });
    expect(emptyFilters.scope).toBe('institucional');
    expect(emptyFilters.programasText).toBe('Todos');

    const singleProg = resolveFlujoExportScope({
      filters: {
        anios: ['__NONE__', '2026'],
        periodos: ['__NONE__'],
        programas: ['__NONE__', 'DERECHO']
      },
      catalogCounts: { anios: 2, periodos: 3, programas: 30 },
      programSummaries: [
        { programa: 'DERECHO', facultad: 'Ciencias Sociales y Humanas', nivel: 'Pregrado' }
      ]
    });
    expect(singleProg.scope).toBe('programa');
    expect(singleProg.programName).toBe('DERECHO');
    expect(singleProg.programFaculty).toBe('Ciencias Sociales y Humanas');
    expect(singleProg.programLevel).toBe('Pregrado');
    expect(singleProg.aniosText).toBe('2026');
    expect(singleProg.periodosText).toBe('Todos');

    const multiProg = resolveFlujoExportScope({
      filters: {
        programas: ['DERECHO', 'INGENIERÍA DE SISTEMAS']
      },
      catalogCounts: { anios: 2, periodos: 3, programas: 30 }
    });
    expect(multiProg.scope).toBe('programas');
    expect(multiProg.programasText).toBe('DERECHO, INGENIERÍA DE SISTEMAS');
  });

  test('validates empty periodRows gracefully', () => {
    expect(() => buildFlujoIngresoExcelWorkbook({ periodRows: [] })).toThrow();
    expect(exportFlujoIngresoExcel({ periodRows: [] })).toBe(false);
  });

  test('generates styled 4-sheet institutional workbook with round-trip verification', () => {
    const { periodRows, programSummaries, detailRows } = buildSampleDataset();
    const fixedDate = new Date(2026, 11, 11, 15, 10, 0);

    const { workbook, filename, scope, summary } = buildFlujoIngresoExcelWorkbook({
      periodRows,
      programSummaries,
      detailRows,
      filters: {
        anios: ['2025', '2026'],
        periodos: ['2025-1', '2025-2', '2026-1'],
        programas: ['DERECHO', 'INGENIERÍA DE SISTEMAS', 'ESPECIALIZACIÓN EN GERENCIA DE PROYECTOS']
      },
      catalogCounts: { anios: 2, periodos: 3, programas: 3 },
      generatedAt: fixedDate
    });

    expect(scope).toBe('institucional');
    expect(filename).toBe('ingreso_academico_institucional_2026-12-11.xlsx');
    expect(summary.totalInscritos).toBe(3600);
    expect(summary.totalAdmitidos).toBe(3160);
    expect(summary.totalPrimerCurso).toBe(2700);

    const buffer = XLSXStyle.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = XLSXStyle.read(buffer, {
      type: 'buffer',
      cellStyles: true,
      cellFormula: true,
      cellNF: true
    });

    expect(parsed.SheetNames).toEqual([
      'Resumen por Período',
      'Comparativo Anual',
      'Resumen por Programa',
      'Detalle Programa y Período'
    ]);

    // Sheet 1: Resumen por Período
    const s1 = parsed.Sheets['Resumen por Período'];
    expect(s1.A1.v).toBe('UNIVERSIDAD CESMAG — SISTEMA INTEGRADO DE GESTIÓN (SIAC)');
    expect(s1.A1.s.fgColor.rgb).toBe('0F2F57');
    expect(s1.A2.v).toContain('INFORME INSTITUCIONAL CONSOLIDADO');
    expect(s1.A3.v).toContain('Alcance: Institucional');
    expect(s1.C6.s.fgColor.rgb).toBe('1D4ED8');
    expect(s1.D6.s.fgColor.rgb).toBe('B91C1C');
    expect(s1.E6.s.fgColor.rgb).toBe('334155');
    expect(s1.F6.s.fgColor.rgb).toBe('0F2F57');

    // Formulas & autofilter on Sheet 1 (rows 7..9 data, 10 total, 11 avg)
    expect(s1['!autofilter']).toEqual({ ref: 'A6:I9' });
    expect(s1.F7.f).toBe('IFERROR(D7/C7,0)');
    expect(s1.F7.f.startsWith('=')).toBe(false);
    expect(s1.F7.v).toBeCloseTo(0.85, 5);
    expect(s1.F7.z).toBe('0.0%');
    expect(s1.I7.v).toBe('—');
    expect(s1.I8.f).toBe('IFERROR((C8-C7)/C7,0)');
    expect(s1.I8.v).toBeCloseTo(0.2, 5);
    expect(s1.C10.f).toBe('SUM(C7:C9)');
    expect(s1.C10.v).toBe(3600);
    expect(s1.C11.f).toBe('AVERAGE(C7:C9)');
    expect(s1.C11.v).toBeCloseTo(1200, 5);

    // Sheet 2: Comparativo Anual (2-tier grouped headers on rows 6-7, data rows 8-9, total 10)
    const s2 = parsed.Sheets['Comparativo Anual'];
    expect(s2['!merges']).toEqual(
      expect.arrayContaining([
        { s: { r: 5, c: 0 }, e: { r: 6, c: 0 } },
        { s: { r: 5, c: 1 }, e: { r: 5, c: 3 } },
        { s: { r: 5, c: 4 }, e: { r: 5, c: 6 } },
        { s: { r: 5, c: 7 }, e: { r: 5, c: 9 } },
        { s: { r: 5, c: 10 }, e: { r: 5, c: 12 } }
      ])
    );
    expect(s2.B6.v).toBe('INSCRITOS');
    expect(s2.B6.s.fgColor.rgb).toBe('1D4ED8');
    expect(s2.E6.s.fgColor.rgb).toBe('B91C1C');
    expect(s2.H6.s.fgColor.rgb).toBe('334155');
    expect(s2.D8.f).toBe('SUM(B8:C8)');
    expect(s2.D8.v).toBe(2200);
    expect(s2.D10.f).toBe('SUM(D8:D9)');
    expect(s2.D10.v).toBe(3600);

    // Sheet 3: Resumen por Programa
    const s3 = parsed.Sheets['Resumen por Programa'];
    expect(s3['!autofilter']).toEqual({ ref: 'A6:K9' }); // Excludes row 10 TOTAL GENERAL
    expect(s3.B7.s.fgColor.rgb).toBe('EDE9FE'); // Ciencias Sociales y Humanas tint
    expect(s3.B8.s.fgColor.rgb).toBe('CFFAFE'); // Ingeniería tint
    expect(s3.B9.s.fgColor.rgb).toBe('DBEAFE'); // Administrativas tint
    expect(s3.K7.f).toBe('IFERROR(E7/$E$10,0)');
    expect(s3.E10.f).toBe('SUM(E7:E9)');

    // Sheet 4: Detalle Programa y Período
    const s4 = parsed.Sheets['Detalle Programa y Período'];
    expect(s4['!autofilter']).toEqual({ ref: 'A6:J8' }); // Excludes row 9 TOTAL GENERAL
    expect(s4.I7.f).toBe('IFERROR(G7/F7,0)');
    expect(s4.J7.f).toBe('IFERROR(H7/G7,0)');
    expect(s4.F9.f).toBe('SUM(F7:F8)');
  });

  test('generates focused 2-sheet program-specific workbook when a single program is filtered', () => {
    const fixedDate = new Date(2026, 11, 11, 15, 10, 0);
    const { workbook, filename, scope, summary } = buildFlujoIngresoExcelWorkbook({
      periodRows: [
        { periodLabel: '2025-1', anio: 2025, inscritos: 300, admitidos: 240, primerCurso: 200 },
        { periodLabel: '2026-1', anio: 2026, inscritos: 350, admitidos: 280, primerCurso: 245 }
      ],
      programSummaries: [
        {
          programa: 'DERECHO',
          facultad: 'Ciencias Sociales y Humanas',
          nivel: 'Pregrado',
          inscritos: 650,
          admitidos: 520,
          primerCurso: 445
        }
      ],
      detailRows: [],
      filters: {
        anios: ['2025', '2026'],
        periodos: [],
        programas: ['DERECHO']
      },
      catalogCounts: { anios: 5, periodos: 10, programas: 30 },
      generatedAt: fixedDate
    });

    expect(scope).toBe('programa');
    expect(filename).toBe('ingreso_academico_derecho_2026-12-11.xlsx');
    expect(summary.programs).toBe(1);

    const buffer = XLSXStyle.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const parsed = XLSXStyle.read(buffer, { type: 'buffer', cellFormula: true });

    expect(parsed.SheetNames).toEqual(['Resumen por Período', 'Comparativo Anual']);
    const s1 = parsed.Sheets['Resumen por Período'];
    expect(s1.A2.v).toBe('INFORME DE INGRESO ACADÉMICO — PROGRAMA: DERECHO');
    expect(s1.A3.v).toContain('Alcance: Programa (DERECHO)');
    expect(s1.A3.v).toContain('Facultad: Ciencias Sociales y Humanas');
    expect(s1.A3.v).toContain('Nivel: Pregrado');
    expect(s1.A9.v).toBe('TOTAL PROGRAMA');
    expect(s1.C9.f).toBe('SUM(C7:C8)');
    expect(s1.C9.v).toBe(650);
  });

  test('exportFlujoIngresoExcel invokes XLSXStyle.writeFile with generated filename', () => {
    const writeSpy = jest.spyOn(XLSXStyle, 'writeFile').mockImplementation(() => {});
    const { periodRows, programSummaries, detailRows } = buildSampleDataset();

    const res = exportFlujoIngresoExcel({
      periodRows,
      programSummaries,
      detailRows,
      filters: { anios: [], periodos: [], programas: [] },
      catalogCounts: { anios: 2, periodos: 3, programas: 3 },
      generatedAt: new Date(2026, 11, 11, 15, 10, 0)
    });

    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy.mock.calls[0][1]).toBe('ingreso_academico_institucional_2026-12-11.xlsx');
    expect(res.scope).toBe('institucional');

    writeSpy.mockRestore();
  });
});
