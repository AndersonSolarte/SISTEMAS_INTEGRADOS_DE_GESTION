const { Op } = require('sequelize');
const { planningContent, fingerprint } = require('./annualActionPlanContent');

function createAnnualOriginBadgeService({ Receipt, Review, Plan, Term, Version }) {
  async function recordEdit(item, options = {}) {
    if (!item.id || item.deleted_at || options.annualCarryForward || options.officialCodeMigration) return;
    const receipt = await Receipt.findOne({ where: { target_plan_id: item.action_plan_id, target_item_id: item.id, automatic_copy: true },
      attributes: ['id'], transaction: options.transaction });
    if (!receipt) return;
    const plan = await Plan.findByPk(item.action_plan_id, { attributes: ['metadata'], transaction: options.transaction });
    const schema = plan?.metadata?.form_schema || {};
    if (fingerprint(planningContent(item._previousDataValues || {}, schema)) === fingerprint(planningContent(item, schema))) return;
    await Review.findOrCreate({ where: { target_item_id: item.id }, defaults: { reviewed_at: new Date(), reviewed_by: item.updated_by || null },
      transaction: options.transaction });
  }

  async function attach(plan, { transaction } = {}) {
    const items = plan.items || [];
    if (!items.length) return plan;
    for (const item of items) {
      if (item.setDataValue) item.setDataValue('annual_origin_badge', null);
      else delete item.annual_origin_badge;
    }
    const receipts = await Receipt.findAll({ where: { target_plan_id: plan.id, target_item_id: { [Op.in]: items.map(item => item.id) }, automatic_copy: true },
      order: [['created_at', 'DESC']], transaction });
    if (!receipts.length) return plan;
    const ids = [...new Set(receipts.map(row => row.target_item_id))];
    const reviews = await Review.findAll({ where: { target_item_id: { [Op.in]: ids } }, attributes: ['target_item_id'], transaction });
    const reviewed = new Set(reviews.map(row => String(row.target_item_id)));
    const histories = await Version.findAll({ where: { action_item_id: { [Op.in]: items.filter(item => Number(item.version) > 1).map(item => item.id) } },
      attributes: ['action_item_id', 'justification'], transaction });
    const origins = await Plan.findAll({ where: { id: { [Op.in]: [...new Set(receipts.map(row => row.source_plan_id))] } }, attributes: ['id', 'term_id'], transaction });
    const terms = await Term.findAll({ where: { id: { [Op.in]: [...new Set(origins.map(row => row.term_id))] } }, attributes: ['id', 'year'], transaction });
    for (const item of items) {
      if (reviewed.has(String(item.id))) continue;
      const receipt = receipts.find(row => String(row.target_item_id) === String(item.id));
      if (!receipt) continue;
      if (Number(item.version) > 1) {
        const history = histories.filter(row => String(row.action_item_id) === String(item.id));
        if (history.length !== Number(item.version) - 1 || history.some(row => row.justification !== 'Actualización automática desde la vigencia anterior.')) continue;
      }
      const origin = origins.find(row => String(row.id) === String(receipt.source_plan_id));
      const term = terms.find(row => String(row.id) === String(origin?.term_id));
      if (!term) continue;
      const badge = { source_year: Number(term.year) };
      if (item.setDataValue) item.setDataValue('annual_origin_badge', badge);
      else item.annual_origin_badge = badge;
    }
    return plan;
  }
  return { recordEdit, attach };
}

let service;
const getService = () => {
  if (!service) {
    const m = require('../models');
    service = createAnnualOriginBadgeService({ Receipt: m.StrategicAnnualCarryForward, Review: m.StrategicAnnualOriginReview,
      Plan: m.StrategicActionPlan, Term: m.StrategicTerm, Version: m.StrategicActionItemVersion });
  }
  return service;
};
module.exports = { createAnnualOriginBadgeService,
  recordAnnualOriginEdit: (...args) => getService().recordEdit(...args), attachAnnualOriginBadges: plan => getService().attach(plan) };
