const test = require('node:test');
const assert = require('node:assert/strict');
const { planningContent, fingerprint, shiftDate, calendarYear } = require('./annualActionPlanContent');

test('projects formulation, shifts real dates, and excludes every execution/provenance lane', () => {
  const item = { activity: 'Mantener el servicio', indicator: 'R-2026-R32-001 Disponibilidad', target: '100%',
    starts_on: '2026-02-02', ends_on: '2026-11-30', current_progress: 95,
    monitoringResults: [{ physical_progress: 95 }], custom_values: {
      indicadorResultado: 'R-2026-R32-001 Disponibilidad', indicadorResultadoActivo: true,
      metaResultado: '100%', monitoring_indicators: { S1: 95 }, official_observations: { S1: 'Ejecutada' },
      fechaInicioResultado: '2026-02-02', fechaFinResultado: '2026-11-30',
      total_progress: 95, progress_s1: 95, legacy_plan_accion_id: 100, source_module: 'legacy',
      pm_monitoring_dates: { 1: '2026-07-31' }, firma: 'image', notas: 'Private',
      presupuesto: 1000, fecha_entrega: '2026-11-30', policy_statistics: { policy: 'a' }
    } };
  const schema = { fields: [{ key: 'presupuesto', data_type: 'currency' }, { key: 'fecha_entrega', data_type: 'date' },
    { key: 'progress_s1', label: 'Avance S1' }] };
  const values = planningContent(item, schema, 2027);
  assert.equal(values.starts_on, '2027-02-02');
  assert.equal(values.ends_on, '2027-11-30');
  assert.equal(values.indicator, 'Disponibilidad');
  assert.deepEqual(values.custom_values, { indicadorResultado: 'Disponibilidad', indicadorResultadoActivo: true,
    metaResultado: '100%', fechaInicioResultado: '2027-02-02', fechaFinResultado: '2027-11-30', presupuesto: 1000, fecha_entrega: '2027-11-30', policy_statistics: { policy: 'a' } });
  assert.equal(values.current_progress, undefined);
  assert.equal(values.monitoringResults, undefined);
  assert.equal(item.custom_values.total_progress, 95);
  assert.equal(shiftDate('2024-02-29', 2025), '2025-02-28');
  const spanning = planningContent({ starts_on: '2026-12-01', ends_on: '2027-02-15' }, {}, 2027, 2026);
  assert.equal(spanning.starts_on, '2027-12-01');
  assert.equal(spanning.ends_on, '2028-02-15');
});

test('fingerprints ignore annual indicator codes, formatting and JSON key ordering, not changed goals', () => {
  const a = { activity: 'Plan  de trabajo', indicator: 'R-2026-R32-001 Informe', target: '100%', co_responsibles: ['a'] };
  const b = { ...a, activity: 'Plan de trabajo', indicator: 'R-2027-R32-005 Informe' };
  assert.equal(fingerprint(planningContent(a)), fingerprint(planningContent(b)));
  assert.notEqual(fingerprint(planningContent(a)), fingerprint(planningContent({ ...b, target: '90%' })));
  assert.equal(calendarYear(new Date('2027-01-01T02:00:00Z')), 2026);
  assert.equal(calendarYear(new Date('2027-01-01T06:00:00Z')), 2027);
});
