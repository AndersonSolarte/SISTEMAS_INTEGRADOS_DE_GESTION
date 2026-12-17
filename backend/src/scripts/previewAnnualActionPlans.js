// Local, read-only validation against the development database. No Drive calls
// or application startup are performed, and existing rows are never modified.
const assert = require('node:assert/strict');
const { sequelize } = require('../config/database');
const { reconcileAnnualActionPlans } = require('../services/annualActionPlanService');

const fingerprint = async () => {
  const result = {};
  for (const table of ['pei_action_plans', 'pei_action_items', 'pei_annual_carry_forward']) {
    const [[row]] = await sequelize.query(`SELECT count(*)::int AS count,
      md5(coalesce(string_agg(t::text, '' ORDER BY id::text), '')) AS fingerprint FROM ${table} t`);
    result[table] = row;
  }
  return result;
};

(async () => {
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST), 'This preview is restricted to a local loopback database.');
  const before = await fingerprint();
  const reports = await reconcileAnnualActionPlans({ dryRun: true });
  const after = await fingerprint();
  assert.deepEqual(after, before, 'Unexpected concurrent change: compare the local snapshot before continuing.');
  const totals = reports.reduce((sum, row) => {
    for (const key of ['createdPlans', 'createdItems', 'updatedItems', 'matchedItems', 'skippedItems']) sum[key] += row[key] || 0;
    if (row.error) sum.pending++;
    return sum;
  }, { plansReviewed: reports.length, createdPlans: 0, createdItems: 0, updatedItems: 0, matchedItems: 0, skippedItems: 0, pending: 0 });
  console.log(JSON.stringify({ mode: 'local_preview', existingDataUnchanged: true, totals }));
})().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => sequelize.close());
