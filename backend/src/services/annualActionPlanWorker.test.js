const test = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');
const { createAnnualActionPlanService } = require('./annualActionPlanService');

test('automatic reconciliation selects the Colombian current year only and isolates a failing plan', async () => {
  const visited = [];
  let selected;
  const model = {
    findAll: async options => {
      selected = options.where;
      return [{ id: 'first' }, { id: 'second' }];
    },
    findByPk: async id => { visited.push(id); if (id === 'first') throw new Error('temporary database failure'); return null; }
  };
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args);
  try {
    const service = createAnnualActionPlanService({ models: { StrategicActionPlan: model,
      StrategicTerm: { findAll: async ({ where }) => { assert.equal(where.year, 2026); return [{ id: 'term-2026' }]; } } },
      sequelize: { transaction: async work => work({}), query: async () => [] } });
    const reports = await service.reconcile({ now: new Date('2027-01-01T02:00:00Z') });
    assert.deepEqual(selected.term_id[Op.in], ['term-2026']);
    assert.deepEqual(selected.status[Op.in], ['active', 'monitoring', 'closed']);
    assert.deepEqual(visited, ['first', 'second']);
    assert.match(reports[0].error, /temporary database failure/);
    assert.equal(reports[1].createdItems, 0);
    assert.equal(errors.length, 1);
  } finally { console.error = original; }
});
