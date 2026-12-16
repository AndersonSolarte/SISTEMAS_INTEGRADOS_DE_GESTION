const { sequelize } = require('../config/database');
const ensureActionPlanNotebookColumns = () => sequelize.query(`
  ALTER TABLE "pei_action_plan_notebooks"
  ADD COLUMN IF NOT EXISTS "commitments" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "conclusions" TEXT NOT NULL DEFAULT ''
`);
module.exports = { ensureActionPlanNotebookColumns };
