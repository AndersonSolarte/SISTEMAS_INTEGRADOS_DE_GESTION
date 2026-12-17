const test = require('node:test');
const assert = require('node:assert/strict');
const { StrategicActionPlan: Plan } = require('../models');
const { findActionPlans } = require('./strategicPlanningDomainService');

test('plan summaries omit capture schemas in SQL while full and analytics reads retain them', async () => {
  const original = Plan.findAll;
  const calls = [];
  Plan.findAll = async options => { calls.push(options); return []; };
  try {
    await findActionPlans({ summary: true, termId: '2027', year: 2027 });
    const compact = calls[0];
    assert.deepEqual(compact.attributes.exclude, ['metadata']);
    assert.match(compact.attributes.include[0][0].val, /metadata.*- 'form_schema'/);
    assert.equal(compact.attributes.include[0][1], 'metadata');
    assert.equal(compact.where.term_id, '2027');
    assert.equal(compact.include[0].where.year, 2027);
    await findActionPlans({ includeItems: true });
    assert.equal(calls[1].attributes, undefined);
    assert.ok(calls[1].include.some(include => include.as === 'items'));
    await findActionPlans();
    assert.equal(calls[2].attributes, undefined);
  } finally { Plan.findAll = original; }
});
