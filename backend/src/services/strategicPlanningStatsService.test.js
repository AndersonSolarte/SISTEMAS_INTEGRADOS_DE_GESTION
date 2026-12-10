const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  StrategicPlan,
  StrategicTerm,
  StrategicActionPlan,
  StrategicCatalogItem,
  StrategicLevel,
  StrategicElement,
  StrategicFieldDefinition
} = require('../models');
const {
  getPlanStatistics,
  invalidateStatsCache,
  resolveItemMonitoringProgress,
  resolveItemMonitoringObservations,
  resolveItemMonitoringStatus,
  capStatisticalPercent
} = require('./strategicPlanningStatsService');

test('statistical calculations for structured and legacy indicators', () => {
  // Simulate item with legacy indicator
  const legacyItem = {
    indicator: '10 convenios firmados',
    target: '10',
    indicator_type: 'Resultado',
    custom_values: {}
  };

  // Simulate item with predesigned structured block (Resultado + Logro)
  const structuredItem = {
    indicator: '50 estudiantes vinculados',
    target: '50',
    indicator_type: 'Resultado',
    custom_values: {
      indicadorResultado: '50 estudiantes vinculados',
      metaResultado: '50',
      indicadorResultadoActivo: true,
      indicadorLogro: '80% de satisfacción en encuestas',
      metaLogro: '80%',
      indicadorLogroActivo: true,
      indicadorImpactoActivo: false
    }
  };

  const countIndicators = (item) => {
    const custom = item.custom_values || {};
    let count = 0;
    if (custom.indicadorResultadoActivo && (custom.indicadorResultado || custom.metaResultado)) count++;
    if (custom.indicadorLogroActivo && (custom.indicadorLogro || custom.metaLogro)) count++;
    if (custom.indicadorImpactoActivo && (custom.indicadorImpacto || custom.metaImpacto)) count++;
    if (count === 0 && (item.indicator || custom.indicator || '').trim()) count = 1;
    return count;
  };

  assert.equal(countIndicators(legacyItem), 1);
  assert.equal(countIndicators(structuredItem), 2);

  const formatRowIndicator = (item) => {
    const custom = item.custom_values || {};
    const parts = [];
    if (custom.indicadorResultado) parts.push(`Resultado: ${custom.indicadorResultado}`);
    if (custom.indicadorLogro) parts.push(`Logro: ${custom.indicadorLogro}`);
    if (custom.indicadorImpacto) parts.push(`Impacto: ${custom.indicadorImpacto}`);
    return parts.length ? parts.join(' | ') : (item.indicator || custom.indicator || '—');
  };

  assert.equal(formatRowIndicator(legacyItem), '10 convenios firmados');
  assert.equal(formatRowIndicator(structuredItem), 'Resultado: 50 estudiantes vinculados | Logro: 80% de satisfacción en encuestas');
});

test('resolveItemMonitoringProgress prioritizes live monitoring results over stale cached fields', () => {
  const periodById = new Map([
    ['p1', { id: 'p1', code: 'S1', position: 1 }],
    ['p2', { id: 'p2', code: 'S2', position: 2 }]
  ]);

  const legacyWithLiveS2 = {
    current_progress: 45,
    custom_values: { progress_s1: 50, progress_s2: 0, total_progress: 50 }
  };
  const liveResults = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'imported' },
    { monitoring_period_id: 'p2', physical_progress: '40.00', status: 'submitted' }
  ];
  assert.deepEqual(resolveItemMonitoringProgress(legacyWithLiveS2, liveResults, periodById), {
    avanceIp: 50,
    avanceIip: 40,
    avanceTotal: 90
  });

  const nativeItem = { current_progress: 30, custom_values: {} };
  const nativeResults = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'submitted' },
    { monitoring_period_id: 'p2', physical_progress: '10.00', status: 'submitted' }
  ];
  assert.deepEqual(resolveItemMonitoringProgress(nativeItem, nativeResults, periodById), {
    avanceIp: 50,
    avanceIip: 10,
    avanceTotal: 60
  });
});

test('resolveItemMonitoringProgress keeps 1% as 1 (not 100%) and preserves untouched imported history', () => {
  const periodById = new Map([
    ['p1', { id: 'p1', code: 'S1', position: 1 }],
    ['p2', { id: 'p2', code: 'S2', position: 2 }]
  ]);

  const onePercentLive = { current_progress: 1, custom_values: {} };
  const onePercentResults = [
    { monitoring_period_id: 'p1', physical_progress: '1.00', status: 'submitted' },
    { monitoring_period_id: 'p2', physical_progress: '0.00', status: 'submitted' }
  ];
  assert.deepEqual(resolveItemMonitoringProgress(onePercentLive, onePercentResults, periodById), {
    avanceIp: 1,
    avanceIip: 0,
    avanceTotal: 1
  });

  const untouchedHistorical = {
    current_progress: 90,
    custom_values: { progress_s1: 0, progress_s2: 0, total_progress: 90 }
  };
  const importedOnly = [
    { monitoring_period_id: 'p1', physical_progress: '0.00', status: 'imported' },
    { monitoring_period_id: 'p2', physical_progress: '0.00', status: 'imported' }
  ];
  assert.deepEqual(resolveItemMonitoringProgress(untouchedHistorical, importedOnly, periodById), {
    avanceIp: 0,
    avanceIip: 0,
    avanceTotal: 90
  });
});

test('resolveItemMonitoringProgress clamps linked Plan de Mejoramiento at 100% while keeping sobrecumplimiento in normal plans', () => {
  const periodById = new Map([
    ['p1', { id: 'p1', code: 'S1', position: 1 }],
    ['p2', { id: 'p2', code: 'S2', position: 2 }]
  ]);
  const results = [
    { monitoring_period_id: 'p1', physical_progress: '60.00', status: 'submitted' },
    { monitoring_period_id: 'p2', physical_progress: '50.00', status: 'submitted' }
  ];

  const linkedPm = { custom_values: { pm_plan_id: 99, source_module: 'plan_mejoramiento' } };
  assert.deepEqual(resolveItemMonitoringProgress(linkedPm, results, periodById), {
    avanceIp: 60,
    avanceIip: 50,
    avanceTotal: 100
  });

  const regularAction = { custom_values: {} };
  assert.deepEqual(resolveItemMonitoringProgress(regularAction, results, periodById), {
    avanceIp: 60,
    avanceIip: 50,
    avanceTotal: 110
  });
});

test('invalidateStatsCache clears cached statistics so subsequent calls query fresh data', async () => {
  const models = [
    StrategicPlan,
    StrategicTerm,
    StrategicActionPlan,
    StrategicCatalogItem,
    StrategicLevel,
    StrategicElement,
    StrategicFieldDefinition
  ];
  const originals = models.map((m) => m.findAll);
  let planQueries = 0;

  StrategicPlan.findAll = async () => {
    planQueries += 1;
    return [{
      id: 'ped-test',
      name: 'PED Test',
      code: 'PED-T',
      starts_on: '2022-01-01',
      ends_on: '2029-12-31',
      status: 'active',
      configuration_version: 1
    }];
  };
  StrategicTerm.findAll = async () => [];
  StrategicActionPlan.findAll = async () => [];
  StrategicCatalogItem.findAll = async () => [];
  StrategicLevel.findAll = async () => [];
  StrategicElement.findAll = async () => [];
  StrategicFieldDefinition.findAll = async () => [];

  try {
    invalidateStatsCache();
    await getPlanStatistics();
    await getPlanStatistics();
    assert.equal(planQueries, 1);

    invalidateStatsCache();
    await getPlanStatistics();
    assert.equal(planQueries, 2);
  } finally {
    models.forEach((m, idx) => { m.findAll = originals[idx]; });
    invalidateStatsCache();
  }
});

test('resolveItemMonitoringObservations prioritizes official observations, then period results, then legacy custom fields', () => {
  const periodById = new Map([
    ['p1', { id: 'p1', code: 'S1', position: 1 }],
    ['p2', { id: 'p2', code: 'S2', position: 2 }]
  ]);

  const itemWithOfficial = {
    custom_values: {
      official_observations: { p1: { text: 'Concepto oficial S1' } },
      observations_s1: 'Legacy S1',
      observations_s2: 'Legacy S2'
    }
  };
  const results = [
    { monitoring_period_id: 'p1', observations: 'Obs resultado S1' },
    { monitoring_period_id: 'p2', observations: 'Obs resultado S2' }
  ];
  assert.deepEqual(resolveItemMonitoringObservations(itemWithOfficial, results, periodById), {
    observacionesIp: 'Concepto oficial S1',
    observacionesIip: 'Obs resultado S2'
  });

  const legacyOnly = {
    custom_values: {
      observations_s1: 'Nota histórica 1',
      observaciones_iip: 'Nota histórica 2'
    }
  };
  assert.deepEqual(resolveItemMonitoringObservations(legacyOnly, [], periodById), {
    observacionesIp: 'Nota histórica 1',
    observacionesIip: 'Nota histórica 2'
  });
});

test('resolveItemMonitoringStatus transitions to Finalizado con novedad when S1 and S2 are registered below 100% and Completado at 100%', () => {
  const periodById = new Map([
    ['p1', { id: 'p1', code: 'S1', position: 1 }],
    ['p2', { id: 'p2', code: 'S2', position: 2 }]
  ]);

  // 1. S1=50% (imported) + S2=41% (submitted) => 91% -> Finalizado con novedad (falta 9%)
  const item91 = { current_progress: 91, custom_values: { progress_s1: 50, progress_s2: 41 } };
  const results91 = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'imported', observations: null },
    { monitoring_period_id: 'p2', physical_progress: '41.00', status: 'submitted', observations: 'okok' }
  ];
  const status91 = resolveItemMonitoringStatus(item91, results91, periodById);
  assert.equal(status91.s1Registrado, true);
  assert.equal(status91.s2Registrado, true);
  assert.equal(status91.seguimientosCompletos, true);
  assert.equal(status91.conNovedad, true);
  assert.equal(status91.estado, 'Finalizado con novedad');
  assert.match(status91.novedadDetalle, /9%/);

  // 2. S1=50% + S2=50% (subsanado por Planeación y Efectividad) => 100% -> Completado sin novedad
  const item100 = { current_progress: 100, custom_values: { progress_s1: 50, progress_s2: 50 } };
  const results100 = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'imported', observations: null },
    { monitoring_period_id: 'p2', physical_progress: '50.00', status: 'submitted', observations: 'Subsanado' }
  ];
  const status100 = resolveItemMonitoringStatus(item100, results100, periodById);
  assert.equal(status100.s1Registrado, true);
  assert.equal(status100.s2Registrado, true);
  assert.equal(status100.seguimientosCompletos, true);
  assert.equal(status100.conNovedad, false);
  assert.equal(status100.estado, 'Completado');

  // 3. S1=20% (imported) + S2=0% (imported placeholder sin observaciones) => En ejecución
  const itemS1Only = { current_progress: 20, custom_values: { progress_s1: 20, progress_s2: 0 } };
  const resultsS1Only = [
    { monitoring_period_id: 'p1', physical_progress: '20.00', status: 'imported', observations: null },
    { monitoring_period_id: 'p2', physical_progress: '0.00', status: 'imported', observations: null }
  ];
  const statusS1Only = resolveItemMonitoringStatus(itemS1Only, resultsS1Only, periodById);
  assert.equal(statusS1Only.s1Registrado, true);
  assert.equal(statusS1Only.s2Registrado, false);
  assert.equal(statusS1Only.seguimientosCompletos, false);
  assert.equal(statusS1Only.conNovedad, false);
  assert.equal(statusS1Only.estado, 'En ejecución');

  // 4. S1=0% (imported) + S2=0% (imported) => Sin iniciar
  const itemZero = { current_progress: 0, custom_values: { progress_s1: 0, progress_s2: 0 } };
  const resultsZero = [
    { monitoring_period_id: 'p1', physical_progress: '0.00', status: 'imported', observations: null },
    { monitoring_period_id: 'p2', physical_progress: '0.00', status: 'imported', observations: null }
  ];
  const statusZero = resolveItemMonitoringStatus(itemZero, resultsZero, periodById);
  assert.equal(statusZero.s1Registrado, false);
  assert.equal(statusZero.s2Registrado, false);
  assert.equal(statusZero.estado, 'Sin iniciar');

  // 5. S1=30% (submitted) + S2=0% explícitamente valorado (submitted con observación) => Finalizado con novedad
  const itemExplicitZeroS2 = { current_progress: 30, custom_values: { progress_s1: 30, progress_s2: 0 } };
  const resultsExplicitZeroS2 = [
    { monitoring_period_id: 'p1', physical_progress: '30.00', status: 'submitted', observations: 'Avance S1' },
    { monitoring_period_id: 'p2', physical_progress: '0.00', status: 'submitted', observations: 'No se ejecutó en S2' }
  ];
  const statusExplicitZeroS2 = resolveItemMonitoringStatus(itemExplicitZeroS2, resultsExplicitZeroS2, periodById);
  assert.equal(statusExplicitZeroS2.s1Registrado, true);
  assert.equal(statusExplicitZeroS2.s2Registrado, true);
  assert.equal(statusExplicitZeroS2.seguimientosCompletos, true);
  assert.equal(statusExplicitZeroS2.conNovedad, true);
  assert.equal(statusExplicitZeroS2.estado, 'Finalizado con novedad');
  assert.match(statusExplicitZeroS2.novedadDetalle, /70%/);

  // 6. 99.5% con S1 y S2 registrados NO pasa a Completado: queda en Finalizado con novedad (faltante 0.5%)
  const item995 = { current_progress: 99.5, custom_values: { progress_s1: 50, progress_s2: 49.5 } };
  const results995 = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'submitted', observations: 'S1' },
    { monitoring_period_id: 'p2', physical_progress: '49.50', status: 'submitted', observations: 'S2' }
  ];
  const status995 = resolveItemMonitoringStatus(item995, results995, periodById);
  assert.equal(status995.seguimientosCompletos, true);
  assert.equal(status995.conNovedad, true);
  assert.equal(status995.estado, 'Finalizado con novedad');
  assert.match(status995.novedadDetalle, /0\.5%/);
});

test('capStatisticalPercent caps overachieved progress at 100 and clamps negatives at 0', () => {
  assert.equal(capStatisticalPercent(200), 100);
  assert.equal(capStatisticalPercent(115), 100);
  assert.equal(capStatisticalPercent(91), 91);
  assert.equal(capStatisticalPercent(0), 0);
  assert.equal(capStatisticalPercent(-5), 0);
});

test('a recorded S2 closes below-target activities even with zero or missing S1, without treating imported zero placeholders as a closing valuation', () => {
  const periods = new Map([['p1', { id: 'p1', code: 'S1', position: 1 }], ['p2', { id: 'p2', code: 'S2', position: 2 }]]);
  for (const total of [0, 50, 80, 99.5]) {
    const result = resolveItemMonitoringStatus({ current_progress: total, custom_values: {} }, [
      { monitoring_period_id: 'p1', physical_progress: 0, status: 'imported' },
      { monitoring_period_id: 'p2', physical_progress: total, status: 'submitted' }
    ], periods);
    assert.equal(result.estado, 'Finalizado con novedad');
    assert.equal(result.s2Registrado, true);
    assert.equal(result.conNovedad, true);
    assert.equal(result.s1Registrado, false);
    assert.equal(result.seguimientosCompletos, false);
  }
  const legacy = resolveItemMonitoringStatus({ current_progress: 80, custom_values: { progress_s1: 0, progress_s2: 80 } }, [], periods);
  assert.equal(legacy.estado, 'Finalizado con novedad');
  const pending = resolveItemMonitoringStatus({ current_progress: 50, custom_values: {} }, [
    { monitoring_period_id: 'p1', physical_progress: 50, status: 'submitted' },
    { monitoring_period_id: 'p2', physical_progress: 0, status: 'imported' }
  ], periods);
  assert.equal(pending.estado, 'En ejecución');
  const completed = resolveItemMonitoringStatus({ current_progress: 100, custom_values: {} }, [
    { monitoring_period_id: 'p2', physical_progress: 100, status: 'submitted' }
  ], periods);
  assert.equal(completed.estado, 'Completado');
});

test('resolveItemMonitoringProgress recovers legacy clamped >100% period scores from monitoring_indicators while keeping PM items and statistical caps at 100%', () => {
  const periodById = new Map([
    ['p1', { id: 'p1', code: 'S1', position: 1 }],
    ['p2', { id: 'p2', code: 'S2', position: 2 }]
  ]);

  // Escenario real de producción: S1=50% y S2=150% guardado antes como 100.00 en physical_progress
  const legacyClampedItem = {
    current_progress: 150,
    custom_values: {
      indicadorResultado: 'Numero de eventos generados',
      indicadorResultadoActivo: true,
      monitoring_indicators: {
        p1: { resultado: { progress: 50, observations: 'Corte 1' } },
        p2: { resultado: { progress: 150, observations: 'Corte 2 sobrecumplido' } }
      }
    }
  };
  const legacyClampedResults = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'submitted' },
    { monitoring_period_id: 'p2', physical_progress: '100.00', status: 'submitted' }
  ];
  const recovered = resolveItemMonitoringProgress(legacyClampedItem, legacyClampedResults, periodById);
  assert.deepEqual(recovered, {
    avanceIp: 50,
    avanceIip: 150,
    avanceTotal: 200
  });
  assert.equal(capStatisticalPercent(recovered.avanceTotal), 100);

  // Almacenamiento nativo directo (S2=150.00 guardado sin recorte)
  const nativeOverachievedResults = [
    { monitoring_period_id: 'p1', physical_progress: '50.00', status: 'submitted' },
    { monitoring_period_id: 'p2', physical_progress: '150.00', status: 'submitted' }
  ];
  assert.deepEqual(resolveItemMonitoringProgress(legacyClampedItem, nativeOverachievedResults, periodById), {
    avanceIp: 50,
    avanceIip: 150,
    avanceTotal: 200
  });

  // Ítem vinculado a Plan de Mejoramiento sigue limitado a 100% por periodo y total
  const linkedPmItem = {
    custom_values: {
      pm_plan_id: 77,
      source_module: 'plan_mejoramiento',
      indicadorResultado: 'Meta PM',
      indicadorResultadoActivo: true,
      monitoring_indicators: {
        p2: { resultado: { progress: 150 } }
      }
    }
  };
  assert.deepEqual(resolveItemMonitoringProgress(linkedPmItem, legacyClampedResults, periodById), {
    avanceIp: 50,
    avanceIip: 100,
    avanceTotal: 100
  });
});
