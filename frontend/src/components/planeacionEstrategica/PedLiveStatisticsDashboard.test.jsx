import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import PedLiveStatisticsDashboard, {
  invalidatePedLiveStatisticsCache,
  prefetchPedLiveStatistics
} from './PedLiveStatisticsDashboard';
import strategicPlanningService from '../../services/strategicPlanningService';

const mockEnqueueSnackbar = jest.fn();

jest.mock('notistack', () => ({
  useSnackbar: () => ({
    enqueueSnackbar: mockEnqueueSnackbar
  })
}));

jest.mock('./PedDataReferenceTables', () => () => <div data-testid="ped-reference-tables" />);

jest.mock('xlsx-js-style', () => ({
  utils: {
    book_new: jest.fn(() => ({})),
    aoa_to_sheet: jest.fn(() => ({})),
    book_append_sheet: jest.fn()
  },
  writeFile: jest.fn()
}));

jest.mock('recharts', () => {
  const MockBox = ({ children }) => <div>{children}</div>;
  return {
    ResponsiveContainer: MockBox,
    BarChart: MockBox,
    Bar: MockBox,
    Cell: MockBox,
    LabelList: () => null,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null
  };
});

jest.mock('../../services/strategicPlanningService', () => ({
  __esModule: true,
  default: {
    getLiveStatistics: jest.fn()
  }
}));

const makeRow = (id, code, ip, iip, total) => ({
  id,
  code,
  plan_id: 'plan-idiomas-2026',
  plan_code: '2026-R14',
  plan_title: 'Plan de Acción Departamento de Idiomas 2026',
  plan_status: 'monitoring',
  objetivo_estrategico: 'OE-002 Articular las labores institucionales',
  lineamiento_estrategico: 'LE-005 Evidenciar la trazabilidad',
  macroactividad: `A-0${id}`,
  actividad: `Actividad ${code}`,
  tipo_indicador: 'Resultado',
  indicador: `Indicador ${code}`,
  meta: '100%',
  starts_on: '2026-01-31',
  ends_on: '2026-11-29',
  anio: 2026,
  dependencia: 'Departamento de Idiomas',
  responsable: 'ADRIANA JULIA ESTER RUALES ARCOS',
  avance_ip: ip,
  avance_iip: iip,
  avance_total: total,
  observaciones_ip: `Obs S1 ${code}`,
  observaciones_iip: iip > 0 ? `Obs S2 ${code}` : '',
  estado: total >= 100 ? 'Completado' : total > 0 ? 'En ejecución' : 'Sin iniciar',
  campos_dinamicos: {}
});

const buildStatsResponse = (rows, generatedAt = '2026-12-02T10:00:00.000Z') => ({
  data: {
    generated_at: generatedAt,
    plan: {
      id: 'ped-1',
      name: 'Plan Estratégico de Desarrollo 2022–2029',
      code: 'PED-2022-2029',
      status: 'active'
    },
    availablePlans: [
      { id: 'ped-1', name: 'Plan Estratégico de Desarrollo 2022–2029', period: '2022–2029', status: 'active' }
    ],
    terms: [{ id: 'term-2026', year: 2026, name: 'Vigencia 2026', status: 'active' }],
    kpis: {
      totalObjetivos: 1,
      totalLineamientos: 1,
      totalActividades: rows.length,
      totalIndicadores: rows.length,
      totalPlanes: 1,
      totalDependencias: 1,
      ejecucionGeneral: 0,
      sinIniciar: 0,
      enEjecucion: rows.length,
      completadas: 0
    },
    objectives: [],
    termsProgress: [],
    dependenciesProgress: [],
    termDependencies: [],
    actionPlansList: [{ id: 'plan-idiomas-2026', code: '2026-R14' }],
    fieldDefinitions: [],
    rows
  }
});

const idiomasBeforeS2 = [
  makeRow('1', '2026-R14-001', 50, 0, 50),
  makeRow('2', '2026-R14-002', 20, 0, 20),
  makeRow('3', '2026-R14-003', 40, 0, 40),
  makeRow('4', '2026-R14-004', 10, 0, 10),
  makeRow('5', '2026-R14-005', 50, 0, 50),
  makeRow('6', '2026-R14-006', 10, 0, 10),
  makeRow('7', '2026-R14-007', 0, 0, 0)
];

const idiomasAfterS2 = [
  makeRow('1', '2026-R14-001', 50, 40, 90),
  makeRow('2', '2026-R14-002', 20, 60, 80),
  makeRow('3', '2026-R14-003', 40, 0, 40),
  makeRow('4', '2026-R14-004', 10, 0, 10),
  makeRow('5', '2026-R14-005', 50, 0, 50),
  makeRow('6', '2026-R14-006', 10, 0, 10),
  makeRow('7', '2026-R14-007', 0, 0, 0)
];

jest.setTimeout(20000);

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  mockEnqueueSnackbar.mockImplementation(() => {});
  invalidatePedLiveStatisticsCache();
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

const kpiCard = (label) => screen.getByText(label).closest('.MuiPaper-root');

test('a recorded second follow-up below 100% is finalized with a finding even if S1 is zero or not recorded', async () => {
  const rows = [
    { ...makeRow('closed-80', '2026-R14-080', 0, 80, 80), s1_registrado: false, s2_registrado: true, seguimientos_completos: false, estado: 'En ejecución' },
    { ...makeRow('closed-0', '2026-R14-081', 0, 0, 0), s1_registrado: true, s2_registrado: true, seguimientos_completos: true, estado: 'En ejecución' },
    { ...makeRow('pending', '2026-R14-082', 50, 0, 50), s1_registrado: true, s2_registrado: false, seguimientos_completos: false, estado: 'En ejecución' }
  ];
  strategicPlanningService.getLiveStatistics.mockResolvedValue(buildStatsResponse(rows));
  await act(async () => { render(<PedLiveStatisticsDashboard />); });
  await act(async () => { fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' })); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' })); });
  for (const code of ['2026-R14-080', '2026-R14-081']) {
    const row = screen.getByText(`Actividad ${code}`).closest('[role="button"]');
    expect(within(row).getAllByText('Finalizada con novedad').length).toBeGreaterThan(0);
    expect(within(row).queryByText('En Proceso')).toBeNull();
  }
  const pending = screen.getByText('Actividad 2026-R14-082').closest('[role="button"]');
  expect(within(pending).getAllByText('En Proceso').length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'Finalizada con novedad (2)' })).toBeTruthy();
});

test('uses stale-while-revalidate on mount and refreshes live on invalidation event, focus, and polling', async () => {
  strategicPlanningService.getLiveStatistics
    .mockResolvedValueOnce(buildStatsResponse(idiomasBeforeS2))
    .mockResolvedValueOnce(buildStatsResponse(idiomasBeforeS2))
    .mockResolvedValueOnce(buildStatsResponse(idiomasAfterS2))
    .mockResolvedValueOnce(buildStatsResponse(idiomasAfterS2))
    .mockResolvedValue(buildStatsResponse(idiomasAfterS2));

  await act(async () => {
    await prefetchPedLiveStatistics();
  });
  expect(strategicPlanningService.getLiveStatistics).toHaveBeenCalledTimes(1);

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  // Mount always fetches live data even when prefetched cache exists
  expect(strategicPlanningService.getLiveStatistics).toHaveBeenCalledTimes(2);

  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' }));
  });
  expect(screen.getByText('Selecciona un filtro para consultar los Planes de Acción')).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' }));
  });
  expect(within(kpiCard('Monitoreo IP')).getByText('25,71%')).toBeTruthy();
  expect(within(kpiCard('Monitoreo IIP')).getByText('0,00%')).toBeTruthy();

  await act(async () => {
    window.dispatchEvent(new Event('siac:ped-statistics-updated'));
  });
  expect(strategicPlanningService.getLiveStatistics).toHaveBeenCalledTimes(3);
  expect(strategicPlanningService.getLiveStatistics).toHaveBeenLastCalledWith({ forceRefresh: 'true' });
  expect(within(kpiCard('Monitoreo IIP')).getByText('14,29%')).toBeTruthy();
  expect(within(kpiCard('Avance General')).getByText('40,00%')).toBeTruthy();

  await act(async () => {
    window.dispatchEvent(new Event('focus'));
  });
  expect(strategicPlanningService.getLiveStatistics).toHaveBeenCalledTimes(4);

  await act(async () => {
    jest.advanceTimersByTime(15000);
  });
  expect(strategicPlanningService.getLiveStatistics).toHaveBeenCalledTimes(5);
});

test('manual Actualizar button requests forceRefresh=true and displays success snackbar', async () => {
  strategicPlanningService.getLiveStatistics.mockResolvedValue(buildStatsResponse(idiomasAfterS2));

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  const refreshBtn = screen.getByRole('button', { name: 'Actualizar' });
  await act(async () => {
    fireEvent.click(refreshBtn);
  });

  expect(strategicPlanningService.getLiveStatistics).toHaveBeenLastCalledWith({ forceRefresh: 'true' });
  expect(mockEnqueueSnackbar).toHaveBeenCalledWith(
    'Datos de monitoreo estadístico actualizados.',
    { variant: 'success' }
  );
});

test('computes exact Departamento de Idiomas 2026 metrics and formats 1% without multiplying by 100', async () => {
  const mixedRows = [
    ...idiomasAfterS2
  ];
  strategicPlanningService.getLiveStatistics.mockResolvedValueOnce(buildStatsResponse(mixedRows));

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' }));
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' }));
  });

  expect(within(kpiCard('Monitoreo IP')).getByText('25,71%')).toBeTruthy();
  expect(within(kpiCard('Monitoreo IIP')).getByText('14,29%')).toBeTruthy();
  expect(within(kpiCard('Avance General')).getByText('40,00%')).toBeTruthy();

  // Verify 1% renders as 1,00% (not 100,00%) and partial S2 divides by totalIndicadores
  invalidatePedLiveStatisticsCache();
  const partialRows = [
    makeRow('10', 'ACT-001', 1, 0, 1),
    makeRow('11', 'ACT-002', 0, null, 0)
  ];
  strategicPlanningService.getLiveStatistics.mockResolvedValueOnce(buildStatsResponse(partialRows));

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
  });

  expect(screen.queryByText('100,00%')).toBeNull();
  expect(within(kpiCard('Monitoreo IP')).getByText('0,50%')).toBeTruthy();
  expect(within(kpiCard('Avance General')).getByText('0,50%')).toBeTruthy();
  expect(screen.getAllByText('1,00%').length).toBeGreaterThanOrEqual(2);
});

test('renders compact activity accordion sorted by code, expands technical sheet on click, and supports expand all, search, and status filters', async () => {
  const unorderedRows = [
    makeRow('4', '2026-R14-004', 10, 0, 10),
    makeRow('1', '2026-R14-001', 50, 40, 90),
    makeRow('7', '2026-R14-007', 0, 0, 0)
  ];
  strategicPlanningService.getLiveStatistics.mockResolvedValueOnce(buildStatsResponse(unorderedRows));

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' }));
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' }));
  });

  // Removed subtitles and bottom live-database footer are absent
  expect(screen.queryByText(/Haz clic sobre cualquier actividad/i)).toBeNull();
  expect(screen.queryByText('Dashboard Interactivo')).toBeNull();
  expect(screen.queryByText('Conexión BD')).toBeNull();
  expect(screen.queryByText(/UNICESMAG — Tablero de Control del Plan Estratégico de Desarrollo/i)).toBeNull();
  expect(screen.queryByText(/Base de datos viva/i)).toBeNull();

  // Compact rows show Activity Name and Code in official code order (001 before 004 before 007)
  const act1 = screen.getByText('Actividad 2026-R14-001');
  const act4 = screen.getByText('Actividad 2026-R14-004');
  const act7 = screen.getByText('Actividad 2026-R14-007');
  expect(act1.compareDocumentPosition(act4) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(act4.compareDocumentPosition(act7) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  // Detail sheet is collapsed initially
  expect(screen.queryByText('Obs S1 2026-R14-001')).toBeNull();
  expect(screen.queryByText('OE-002 Articular las labores institucionales')).toBeNull();

  // Clicking activity row expands full technical sheet
  const act1Button = act1.closest('[role="button"]');
  expect(act1Button.getAttribute('aria-expanded')).toBe('false');
  await act(async () => {
    fireEvent.click(act1);
  });
  expect(act1Button.getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByText('OE-002 Articular las labores institucionales')).toBeTruthy();
  expect(screen.getByText('LE-005 Evidenciar la trazabilidad')).toBeTruthy();
  expect(screen.getByText('Indicador 2026-R14-001')).toBeTruthy();
  expect(screen.getByText('Plazo: 31 ene 2026 – 29 nov 2026')).toBeTruthy();
  expect(screen.getByText('Obs S1 2026-R14-001')).toBeTruthy();
  expect(screen.getByText('Obs S2 2026-R14-001')).toBeTruthy();

  // Clicking again collapses it
  await act(async () => {
    fireEvent.click(act1);
  });
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(act1Button.getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByText('Obs S1 2026-R14-001')).toBeNull();

  // Expandir todo opens all visible rows; Contraer todo closes them
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Expandir todo' }));
  });
  expect(screen.getByText('Obs S1 2026-R14-001')).toBeTruthy();
  expect(screen.getByText('Obs S1 2026-R14-004')).toBeTruthy();
  expect(screen.getByText('Obs S1 2026-R14-007')).toBeTruthy();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Contraer todo' }));
  });
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(screen.queryByText('Obs S1 2026-R14-004')).toBeNull();

  // Status filter chip filters down to Pendientes (1)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Pendientes (1)' }));
  });
  expect(screen.queryByText('Actividad 2026-R14-001')).toBeNull();
  expect(screen.getByText('Actividad 2026-R14-007')).toBeTruthy();

  // Reset to Todas and test inline search
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Todas (3)' }));
  });
  const searchInput = screen.getByPlaceholderText('Buscar código, actividad o indicador...');
  await act(async () => {
    fireEvent.change(searchInput, { target: { value: 'R14-004' } });
  });
  expect(screen.queryByText('Actividad 2026-R14-001')).toBeNull();
  expect(screen.getByText('Actividad 2026-R14-004')).toBeTruthy();
});

test('marks activities with both S1 and S2 follow-ups as single Finalizada con novedad chip, preserves non-bold full text, enforces 100% for Cumplido, and shows baseline alert over 100%', async () => {
  const row91 = {
    ...makeRow('1', '2026-R14-001', 50, 41, 91),
    s1_registrado: true,
    s2_registrado: true,
    seguimientos_completos: true,
    con_novedad: true,
    novedad_detalle: 'Seguimientos S1 y S2 registrados con avance del 91% (faltante del 9% para completar la meta). Planeación y Efectividad puede ajustar o subsanar desde su perfil.',
    estado: 'Finalizado con novedad'
  };
  const row995 = {
    ...makeRow('2', '2026-R14-002', 50, 49.5, 99.5),
    s1_registrado: true,
    s2_registrado: true,
    seguimientos_completos: true,
    con_novedad: true,
    novedad_detalle: 'Seguimientos S1 y S2 registrados con avance del 99.5% (faltante del 0.5% para completar la meta). Planeación y Efectividad puede ajustar o subsanar desde su perfil.',
    estado: 'Finalizado con novedad'
  };
  const row200 = {
    ...makeRow('3', '2026-R14-007', 100, 100, 200),
    s1_registrado: true,
    s2_registrado: true,
    seguimientos_completos: true,
    con_novedad: false,
    estado: 'Completado'
  };
  const row100Subsanated = {
    ...row91,
    avance_iip: 50,
    avance_total: 100,
    con_novedad: false,
    novedad_detalle: '',
    estado: 'Completado'
  };

  strategicPlanningService.getLiveStatistics
    .mockResolvedValueOnce(buildStatsResponse([row91, row995, row200]))
    .mockResolvedValueOnce(buildStatsResponse([row100Subsanated, row995, row200]));

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' }));
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' }));
  });

  // Activity text has regular font weight (400) and no ellipsis clamping
  const act1Text = screen.getByText('Actividad 2026-R14-001');
  const act1Style = window.getComputedStyle(act1Text);
  expect(act1Style.fontWeight).toBe('400');
  expect(act1Style.webkitLineClamp || '').not.toBe('2');

  // 2026-R14-001 (91%) and 2026-R14-002 (99.5%) render one single Finalizada con novedad chip
  const act1Row = act1Text.closest('.MuiPaper-root');
  expect(within(act1Row).getAllByText('Finalizada con novedad').length).toBeGreaterThanOrEqual(1);
  expect(within(act1Row).queryByText('Con novedad')).toBeNull();
  expect(within(act1Row).queryByText('Cumplido')).toBeNull();

  const act995Row = screen.getByText('Actividad 2026-R14-002').closest('.MuiPaper-root');
  expect(within(act995Row).getAllByText('Finalizada con novedad').length).toBeGreaterThanOrEqual(1);
  expect(within(act995Row).queryByText('Cumplido')).toBeNull();

  // 2026-R14-007 (200%) renders Cumplido, suppresses AUTO, hides inline text banner under activity, and attaches baseline suggestion on 200,00%
  const act200Row = screen.getByText('Actividad 2026-R14-007').closest('.MuiPaper-root');
  expect(within(act200Row).getAllByText('Cumplido').length).toBeGreaterThanOrEqual(1);
  expect(within(act200Row).queryByText('AUTO')).toBeNull();
  expect(within(act200Row).queryByText(/Sobrecumplimiento \(>100%\):/i)).toBeNull();
  expect(within(act200Row).getByLabelText(/Verificar y aumentar línea base de meta para próximas actividades/i)).toBeTruthy();

  // Filter pill isolates Finalizada con novedad (2)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Finalizada con novedad (2)' }));
  });
  expect(screen.getByText('Actividad 2026-R14-001')).toBeTruthy();
  expect(screen.getByText('Actividad 2026-R14-002')).toBeTruthy();
  expect(screen.queryByText('Actividad 2026-R14-007')).toBeNull();

  // Expanding 91% displays novedad alert and Planeación y Efectividad subsanación note
  await act(async () => {
    fireEvent.click(screen.getByText('Actividad 2026-R14-001'));
  });
  expect(screen.getByText(/Finalizada con novedad:/i)).toBeTruthy();
  expect(screen.getByText(/Planeación y Efectividad puede ajustar o subsanar/i)).toBeTruthy();

  // Simulating live sync after Planeación y Efectividad subsanates S2 to 50% (100% total)
  await act(async () => {
    window.dispatchEvent(new Event('siac:ped-statistics-updated'));
  });

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Todas (3)' }));
  });
  const updatedRow = screen.getByText('Actividad 2026-R14-001').closest('.MuiPaper-root');
  expect(within(updatedRow).getAllByText('Cumplido').length).toBeGreaterThanOrEqual(1);
  expect(within(updatedRow).queryByText('Finalizada con novedad')).toBeNull();

  // Expanding >100% row shows overachievement Alert inside technical sheet
  await act(async () => {
    fireEvent.click(screen.getByText('Actividad 2026-R14-007'));
  });
  expect(screen.getByText(/Sobrecumplimiento de meta/i)).toBeTruthy();
  expect(screen.getAllByText(/Verificar y aumentar línea base de meta para próximas actividades/i).length).toBeGreaterThanOrEqual(1);
});

test('caps statistical averages at 100% per activity (IP+IIP=Avance General), counts duplicate-text activities uniquely, hides DynamicFieldsSummary, and auto-syncs initial dashboard', async () => {
  const idiomas7Rows = [
    makeRow('1', '2026-R14-001', 50, 41, 91),
    makeRow('2', '2026-R14-002', 20, 0, 20),
    makeRow('3', '2026-R14-003', 40, 45, 85),
    makeRow('4', '2026-R14-004', 10, 0, 10),
    makeRow('5', '2026-R14-005', 50, 0, 50),
    { ...makeRow('6', '2026-R14-006', 10, 0, 10), actividad: 'A-052 Diseñar estrategias Saber PRO' },
    { ...makeRow('7', '2026-R14-007', 100, 100, 200), actividad: 'A-052 Diseñar estrategias Saber PRO', s1_registrado: true, s2_registrado: true }
  ];
  const idiomas8Rows = [
    ...idiomas7Rows,
    makeRow('8', '2026-R14-008', 0, 0, 0)
  ];

  const initialResp = buildStatsResponse(idiomas7Rows);
  initialResp.data.fieldDefinitions = [
    { id: 'f1', key: 'activity', label: 'Actividad', data_type: 'long_text', active: true, filled_count: 7, empty_count: 0 }
  ];
  const updatedResp = buildStatsResponse(idiomas8Rows);
  updatedResp.data.fieldDefinitions = initialResp.data.fieldDefinitions;

  strategicPlanningService.getLiveStatistics
    .mockResolvedValueOnce(initialResp)
    .mockResolvedValueOnce(updatedResp);

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  // Cobertura de campos configurables del PED table is removed
  expect(screen.queryByText('Cobertura de campos configurables del PED')).toBeNull();

  // Actividades PED counts 2026-R14-006 and 2026-R14-007 distinctly (7, not 6) even with identical activity descriptions
  expect(within(kpiCard('Actividades PED')).getByText('7')).toBeTruthy();
  expect(within(kpiCard('Indicadores de Gestión')).getByText('7')).toBeTruthy();

  // Switching to Planes de Acción requires a filter first, then shows capped KPIs: Monitoreo IP (40,00%) + Monitoreo IIP (12,29%) = Avance General (52,29%)
  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' }));
  });
  expect(screen.getByText('Selecciona un filtro para consultar los Planes de Acción')).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' }));
  });
  expect(within(kpiCard('Monitoreo IP')).getByText('40,00%')).toBeTruthy();
  expect(within(kpiCard('Monitoreo IIP')).getByText('12,29%')).toBeTruthy();
  expect(within(kpiCard('Avance General')).getByText('52,29%')).toBeTruthy();

  // Return to initial general dashboard and broadcast mutation (new 8th activity added)
  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Estadística Planes de Acción' }));
  });
  expect(within(kpiCard('Actividades PED')).getByText('8')).toBeTruthy();
});

test('keeps Estadística Planes de Acción general without filters while Planes de Acción requires at least one filter (dependency alone or year alone)', async () => {
  const multiRows = [
    { ...makeRow('10', '2025-R14-001', 50, 50, 100), anio: 2025, dependencia: 'Departamento de Idiomas' },
    { ...makeRow('11', '2026-R14-001', 50, 41, 91), anio: 2026, dependencia: 'Departamento de Idiomas' },
    { ...makeRow('12', '2026-R01-001', 30, 0, 30), anio: 2026, dependencia: 'Vicerrectoría Académica', responsable: 'OTRO' }
  ];
  strategicPlanningService.getLiveStatistics.mockResolvedValue(buildStatsResponse(multiRows));

  await act(async () => {
    render(<PedLiveStatisticsDashboard />);
  });

  // Initial Estadística Planes de Acción tab displays all 3 general records without filters
  expect(within(kpiCard('Indicadores de Gestión')).getByText('3')).toBeTruthy();
  expect(screen.getByText('Registros filtrados: 3')).toBeTruthy();

  // Switch to Planes de Acción without filters: hides stats & rows and prompts for filter
  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Planes de Acción' }));
  });
  expect(screen.getByText('Selecciona un filtro para consultar los Planes de Acción')).toBeTruthy();
  expect(screen.getByText('Selecciona al menos un filtro')).toBeTruthy();
  expect(screen.queryByText('Monitoreo IP')).toBeNull();
  expect(screen.queryByText('Actividad 2026-R14-001')).toBeNull();

  // Select ONLY Plan de Acción / Dependencia: shows all years for Departamento de Idiomas (2025 + 2026)
  const depInput = screen.getByLabelText('Plan de Acción / Dependencia');
  await act(async () => {
    fireEvent.mouseDown(depInput);
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('option', { name: 'Departamento de Idiomas' }));
  });
  expect(screen.queryByText('Selecciona un filtro para consultar los Planes de Acción')).toBeNull();
  expect(screen.getByText('Plan de Acción Todas las Vigencias')).toBeTruthy();
  expect(screen.getByText('Actividad 2025-R14-001')).toBeTruthy();
  expect(screen.getByText('Actividad 2026-R14-001')).toBeTruthy();
  expect(screen.queryByText('Actividad 2026-R01-001')).toBeNull();

  // Reset filters -> back to filter prompt
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
  });
  expect(screen.getByText('Selecciona un filtro para consultar los Planes de Acción')).toBeTruthy();

  // Select ONLY Vigencia / Año via quick chip: shows all dependencies in 2026
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Vigencia 2026' }));
  });
  expect(screen.getByText('Plan de Acción 2026')).toBeTruthy();
  expect(screen.getByText('Actividad 2026-R14-001')).toBeTruthy();
  expect(screen.getByText('Actividad 2026-R01-001')).toBeTruthy();
  expect(screen.queryByText('Actividad 2025-R14-001')).toBeNull();
});
