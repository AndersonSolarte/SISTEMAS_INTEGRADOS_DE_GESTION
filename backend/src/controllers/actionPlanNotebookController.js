const { planNotebook } = require('../services/actionPlanNotebookService');
const { sendPlanningError } = require('../services/strategicPlanningPublicError');
const handler = update => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const data = await planNotebook({ id: req.params.id, user: req.user, ...(update ? { update: req.body || {} } : {}) });
    res.json({ success: true, data });
  } catch (error) { sendPlanningError(res, error); }
};
module.exports = { getNotebook: handler(false), saveNotebook: handler(true) };
