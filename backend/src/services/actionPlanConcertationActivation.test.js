const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');
const { StrategicActionPlan, StrategicMeeting } = require('../models');
const controller = require('../controllers/strategicPlanningController');

test('manual activation cannot use a follow-up as its enabling minute', async () => {
  const originals = [StrategicActionPlan.findByPk, StrategicMeeting.findOne, console.error];
  let changes = 0;
  StrategicActionPlan.findByPk = async () => ({ id: 'plan', responsible_user_id: 9, async update() { changes++; } });
  StrategicMeeting.findOne = async (options) => {
    assert.equal(options.where.action_plan_id, 'plan');
    assert.deepEqual(options.where.type[Op.in], ['formulation', 'concertation']);
    return null; // Only signed monitoring minutes exist in this plan.
  };
  console.error = () => {};
  try {
    let response, status;
    await controller.transitionActionPlan({ params: { id: 'plan' }, body: { action: 'activate' }, user: { id: 9, role: 'administrador' }, headers: {} }, {
      status(value) { status = value; return this; }, json(value) { response = value; }
    });
    assert.equal(status, 409);
    assert.equal(response.success, false);
    assert.equal(changes, 0);
  } finally { [StrategicActionPlan.findByPk, StrategicMeeting.findOne, console.error] = originals; }
});
