const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sequelize } = require('../config/database');
const { StrategicMonitoringResult, StrategicMonitoringPeriod, StrategicAuditEvent } = require('../models');
const { upsertMonitoring } = require('./strategicPlanningDomainService');

test('a missing active indicator contributes zero and a blank ghost indicator does not change the denominator', async () => {
  const originals = [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicMonitoringResult.findAll, StrategicAuditEvent.create];
  const result = { id: 'result', physical_progress: 0, status: 'draft', toJSON() { return { id: this.id }; }, async update(values) { Object.assign(this, values); } };
  sequelize.transaction = async (callback) => callback({});
  StrategicMonitoringResult.findOrCreate = async () => [result, true];
  StrategicMonitoringResult.findAll = async () => [result];
  StrategicAuditEvent.create = async () => ({});
  const actionItem = { id: 'item', custom_values: { indicadorResultado: 'Informes', indicadorResultadoActivo: true, indicadorLogro: 'Cobertura', indicadorLogroActivo: true, indicadorImpacto: '', indicadorImpactoActivo: true }, async update(values) { Object.assign(this, values); } };
  try {
    await upsertMonitoring({ req: { user: { id: 1, role: 'administrador' }, headers: {} }, actionItem, periodId: 'period', payload: { indicators_progress: { Resultado: { progress: 50 } } } });
    assert.equal(result.physical_progress, 25);
    assert.equal(actionItem.current_progress, 25);
  } finally { [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicMonitoringResult.findAll, StrategicAuditEvent.create] = originals; }
});
test('saving indicator progress initializes custom values before use and retains them', async () => {
  const originals = [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicMonitoringResult.findAll, StrategicAuditEvent.create];
  const result = { id: 'result', physical_progress: 0, status: 'draft', toJSON() { return { id: this.id }; }, async update(values) { Object.assign(this, values); } };
  sequelize.transaction = async (callback) => callback({});
  StrategicMonitoringResult.findOrCreate = async () => [result, true];
  StrategicMonitoringResult.findAll = async () => [result];
  StrategicAuditEvent.create = async () => ({});
  const actionItem = { id: 'item', custom_values: { existing: 'preserved' }, async update(values) { Object.assign(this, values); } };
  const scores = { Resultado: { progress: 40 }, Logro: { progress: 80 } };
  try {
    await upsertMonitoring({ req: { user: { id: 1, role: 'administrador' }, headers: {} }, actionItem, periodId: 'period', payload: { indicators_progress: scores } });
    assert.equal(result.physical_progress, 60);
    assert.equal(actionItem.current_progress, 60);
    assert.deepEqual(actionItem.custom_values.monitoring_indicators.period, scores);
    assert.equal(actionItem.custom_values.existing, 'preserved');
  } finally { [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicMonitoringResult.findAll, StrategicAuditEvent.create] = originals; }
});

test('official concepts stay in their activity and cut and survive subsequent evidence submissions', async () => {
  const originals = [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicMonitoringResult.findAll, StrategicAuditEvent.create];
  const makeResult = (id, item, period, concept, progress) => ({ id, action_item_id: item, monitoring_period_id: period,
    observations: concept, physical_progress: progress, achieved_value: 'Soportes revisados', status: 'approved', version: 1,
    toJSON() { return { id: this.id, observations: this.observations }; }, async update(values) { Object.assign(this, values); } });
  const s1 = makeResult('r1', 'a', 's1', 'Revisar soportes S1', 100);
  const s2 = makeResult('r2', 'a', 's2', 'Pendientes de S2', 0);
  const other = makeResult('r3', 'b', 's1', 'Otra actividad', 80);
  const records = [s1, s2, other];
  sequelize.transaction = async (fn) => fn({});
  StrategicMonitoringResult.findOrCreate = async ({ where }) => [records.find((r) => r.action_item_id === where.action_item_id && r.monitoring_period_id === where.monitoring_period_id), false];
  StrategicMonitoringResult.findAll = async ({ where }) => records.filter((r) => r.action_item_id === where.action_item_id);
  StrategicAuditEvent.create = async () => ({});
  const actionItem = { id: 'a', custom_values: {}, async update(values) { Object.assign(this, values); } };
  const planning = { user: { id: 1, role: 'planeacion_efectividad' }, headers: {} };
  try {
    await upsertMonitoring({ req: planning, actionItem, periodId: 's1', payload: { observations: 'Concepto oficial S1' } });
    assert.equal(s1.observations, 'Concepto oficial S1');
    assert.equal(s2.observations, 'Pendientes de S2');
    assert.equal(other.observations, 'Otra actividad');
    await assert.rejects(upsertMonitoring({ req: { user: { id: 2, role: 'usuario' }, headers: {} }, actionItem, periodId: 's1',
      payload: { status: 'submitted', observations: 'Intento de sustituir concepto', physical_progress: 0,
        indicators_progress: { principal: { progress: 0, observations: 'Otro texto' } } } }), { statusCode: 403 });
    await upsertMonitoring({ req: { user: { id: 2, role: 'usuario' }, headers: {} }, actionItem, periodId: 's1', payload: { status: 'submitted' } });
    assert.equal(s1.observations, 'Concepto oficial S1');
    assert.equal(s1.physical_progress, 100);
    assert.equal(s1.achieved_value, 'Soportes revisados');
    assert.equal(actionItem.custom_values.monitoring_indicators, undefined);
    await upsertMonitoring({ req: planning, actionItem, periodId: 's1', payload: { status: 'submitted' } });
    assert.equal(s1.observations, 'Concepto oficial S1');
    await upsertMonitoring({ req: planning, actionItem, periodId: 's2', payload: { observations: '' } });
    assert.equal(s2.observations, null);
    assert.equal(s1.observations, 'Concepto oficial S1');
  } finally {
    [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicMonitoringResult.findAll, StrategicAuditEvent.create] = originals;
  }
});

test('only administrators and planning effectiveness may correct or delete an official concept', async () => {
  const originals = [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicAuditEvent.create];
  sequelize.transaction = async (fn) => fn({});
  let touched = 0;
  const result = { id: 'r', observations: 'Original', physical_progress: 80, status: 'approved', version: 2,
    toJSON() { return { observations: this.observations, physical_progress: this.physical_progress }; },
    async update(values) { Object.assign(this, values); } };
  StrategicMonitoringResult.findOrCreate = async () => { touched++; return [result, false]; };
  const events = [];
  StrategicAuditEvent.create = async (values) => { events.push(values); return {}; };
  const item = { id: 'a', current_progress: 80, custom_values: { official_observations: { s2: { text: 'Otro corte' } } },
    async update(values) { Object.assign(this, values); } };
  try {
    for (const role of ['usuario', 'planeacion_estrategica', 'autoevaluacion', 'gestion_informacion']) {
      for (const observations of ['', 'Cambiar']) await assert.rejects(upsertMonitoring({ req: { user: { id: 2, role }, headers: {} },
        actionItem: item, periodId: 's1', payload: { observations } }), { statusCode: 403 });
    }
    assert.equal(touched, 0);
    for (const role of ['administrador', 'planeacion_efectividad']) {
      await upsertMonitoring({ req: { user: { id: 1, role }, headers: {} }, actionItem: item, periodId: 's1', payload: { observations: 'Corregido' } });
      assert.equal(result.observations, 'Corregido');
      await upsertMonitoring({ req: { user: { id: 1, role }, headers: {} }, actionItem: item, periodId: 's1', payload: { observations: '' } });
      assert.equal(result.observations, null);
      assert.equal(result.physical_progress, 80);
      assert.equal(result.status, 'approved');
      assert.equal(item.current_progress, 80);
      assert.equal(item.custom_values.official_observations.s1.text, '');
      assert.equal(item.custom_values.official_observations.s2.text, 'Otro corte');
    }
    assert.equal(events.length, 4);
  } finally { [sequelize.transaction, StrategicMonitoringResult.findOrCreate, StrategicAuditEvent.create] = originals; }
});

test('upsertMonitoring sums S1 and S2 progress and syncs custom_values on regular action items', async () => {
  const originals = [
    sequelize.transaction,
    StrategicMonitoringResult.findOrCreate,
    StrategicMonitoringResult.findAll,
    StrategicMonitoringPeriod.findAll,
    StrategicAuditEvent.create
  ];
  const p1Id = '11111111-1111-4111-8111-111111111111';
  const p2Id = '22222222-2222-4222-8222-222222222222';
  const period1 = { id: p1Id, code: 'S1', position: 1 };
  const period2 = { id: p2Id, code: 'S2', position: 2 };
  const rowsByPeriod = new Map();

  sequelize.transaction = async (fn) => fn({});
  StrategicMonitoringResult.findOrCreate = async ({ where }) => {
    const existing = rowsByPeriod.get(where.monitoring_period_id);
    if (existing) return [existing, false];
    const created = {
      id: `res-${where.monitoring_period_id}`,
      action_item_id: where.action_item_id,
      monitoring_period_id: where.monitoring_period_id,
      physical_progress: 0,
      observations: null,
      status: 'draft',
      version: 1,
      toJSON() { return { id: this.id, physical_progress: this.physical_progress }; },
      async update(values) { Object.assign(this, values); }
    };
    rowsByPeriod.set(where.monitoring_period_id, created);
    return [created, true];
  };
  StrategicMonitoringResult.findAll = async () => Array.from(rowsByPeriod.values());
  StrategicMonitoringPeriod.findAll = async () => [period1, period2];
  StrategicAuditEvent.create = async () => ({});

  const actionItem = {
    id: 'item-regular',
    custom_values: { progress_s1: 0, progress_s2: 0 },
    async update(values) { Object.assign(this, values); }
  };

  try {
    const req = { user: { id: 1, role: 'planeacion_efectividad' }, headers: {} };
    await upsertMonitoring({
      req,
      actionItem,
      periodId: p1Id,
      period: period1,
      payload: { physical_progress: 50, observations: 'Corte 1', status: 'submitted' }
    });
    assert.equal(actionItem.current_progress, 50);
    assert.equal(actionItem.custom_values.progress_s1, 50);
    assert.equal(actionItem.custom_values.total_progress, 50);

    await upsertMonitoring({
      req,
      actionItem,
      periodId: p2Id,
      period: period2,
      payload: { physical_progress: 40, observations: 'Corte 2', status: 'submitted' }
    });
    assert.equal(actionItem.current_progress, 90);
    assert.equal(actionItem.custom_values.progress_s1, 50);
    assert.equal(actionItem.custom_values.progress_s2, 40);
    assert.equal(actionItem.custom_values.observations_s1, 'Corte 1');
    assert.equal(actionItem.custom_values.observations_s2, 'Corte 2');
    assert.equal(actionItem.custom_values.total_progress, 90);
  } finally {
    [
      sequelize.transaction,
      StrategicMonitoringResult.findOrCreate,
      StrategicMonitoringResult.findAll,
      StrategicMonitoringPeriod.findAll,
      StrategicAuditEvent.create
    ] = originals;
  }
});

test('upsertMonitoring preserves >100% period indicators_progress on regular items while clamping linked PM items at 100%', async () => {
  const originals = [
    sequelize.transaction,
    StrategicMonitoringResult.findOrCreate,
    StrategicMonitoringResult.findAll,
    StrategicMonitoringPeriod.findAll,
    StrategicAuditEvent.create
  ];
  const p1Id = '11111111-1111-4111-8111-111111111111';
  const p2Id = '22222222-2222-4222-8222-222222222222';
  const period1 = { id: p1Id, code: 'S1', position: 1 };
  const period2 = { id: p2Id, code: 'S2', position: 2 };
  const rowsByItemAndPeriod = new Map();

  sequelize.transaction = async (fn) => fn({});
  StrategicMonitoringResult.findOrCreate = async ({ where }) => {
    const key = `${where.action_item_id}:${where.monitoring_period_id}`;
    const existing = rowsByItemAndPeriod.get(key);
    if (existing) return [existing, false];
    const created = {
      id: `res-${key}`,
      action_item_id: where.action_item_id,
      monitoring_period_id: where.monitoring_period_id,
      physical_progress: 0,
      observations: null,
      status: 'draft',
      version: 1,
      toJSON() { return { id: this.id, physical_progress: this.physical_progress }; },
      async update(values) { Object.assign(this, values); }
    };
    rowsByItemAndPeriod.set(key, created);
    return [created, true];
  };
  StrategicMonitoringResult.findAll = async ({ where }) => Array.from(rowsByItemAndPeriod.values()).filter((r) => r.action_item_id === where.action_item_id);
  StrategicMonitoringPeriod.findAll = async () => [period1, period2];
  StrategicAuditEvent.create = async () => ({});

  const regularItem = {
    id: 'item-overachieved',
    custom_values: {
      indicadorResultado: 'Numero de eventos generados',
      indicadorResultadoActivo: true
    },
    async update(values) { Object.assign(this, values); }
  };
  const linkedPmItem = {
    id: 'item-linked-pm',
    custom_values: {
      pm_plan_id: 99,
      source_module: 'plan_mejoramiento',
      indicadorResultado: 'Meta PM vinculada',
      indicadorResultadoActivo: true
    },
    async update(values) { Object.assign(this, values); }
  };

  try {
    const req = { user: { id: 1, role: 'planeacion_efectividad' }, headers: {} };

    await upsertMonitoring({
      req,
      actionItem: regularItem,
      periodId: p1Id,
      period: period1,
      payload: {
        physical_progress: 50,
        indicators_progress: { resultado: { progress: 50, observations: 'Corte 1' } },
        status: 'submitted'
      }
    });
    const savedS2 = await upsertMonitoring({
      req,
      actionItem: regularItem,
      periodId: p2Id,
      period: period2,
      payload: {
        physical_progress: 150,
        indicators_progress: { resultado: { progress: 150, observations: 'Sobrecumplimiento S2' } },
        status: 'submitted'
      }
    });

    assert.equal(savedS2.physical_progress, 150);
    assert.equal(regularItem.custom_values.progress_s2, 150);
    assert.equal(regularItem.current_progress, 200);
    assert.equal(regularItem.custom_values.total_progress, 200);

    const savedPmS2 = await upsertMonitoring({
      req,
      actionItem: linkedPmItem,
      periodId: p2Id,
      period: period2,
      payload: {
        physical_progress: 150,
        indicators_progress: { resultado: { progress: 150, observations: 'Tope PM' } },
        status: 'submitted'
      }
    });

    assert.equal(savedPmS2.physical_progress, 100);
    assert.equal(linkedPmItem.custom_values.progress_s2, 100);
    assert.equal(linkedPmItem.current_progress, 100);
    assert.equal(linkedPmItem.custom_values.total_progress, 100);
  } finally {
    [
      sequelize.transaction,
      StrategicMonitoringResult.findOrCreate,
      StrategicMonitoringResult.findAll,
      StrategicMonitoringPeriod.findAll,
      StrategicAuditEvent.create
    ] = originals;
  }
});
