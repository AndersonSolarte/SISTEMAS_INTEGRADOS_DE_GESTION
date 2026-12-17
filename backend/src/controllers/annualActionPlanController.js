const { getAnnualQueue } = require('../services/annualActionPlanQueue');
const { sendPlanningError } = require('../services/strategicPlanningPublicError');
const handle = fn => async (req, res) => {
  try { res.set('Cache-Control', 'no-store'); res.json({ success: true, data: await fn(req) }); }
  catch (error) { sendPlanningError(res, error); }
};
module.exports = {
  list: handle(req => getAnnualQueue().list({ actor: req.user, pedId: req.query.strategicPlanId })),
  review: handle(req => getAnnualQueue().review({ actor: req.user, id: req.params.id, decision: req.body.decision }))
};
