const { Op } = require('sequelize');
const { planningContent, fingerprint } = require('./annualActionPlanContent');

async function canEditAnnualRevision({ item, candidates, values, plan, Receipt, transaction }) {
  if (!item?.id || !candidates.length) return false;
  const ids = [item.id, ...candidates.map(row => row.id)];
  const receipts = await Receipt.findAll({ where: { target_plan_id: plan.id, target_item_id: { [Op.in]: ids } }, transaction });
  const families = id => new Set(receipts.filter(row => String(row.target_item_id) === String(id)).map(row => String(row.source_item_id)));
  let shared = families(item.id);
  for (const sibling of candidates) {
    const siblingFamilies = families(sibling.id);
    shared = new Set([...shared].filter(id => siblingFamilies.has(id)));
  }
  if (!shared.size) return false;
  const schema = plan.metadata?.form_schema || {};
  const businessHash = value => {
    const content = planningContent(value, schema);
    delete content.custom_values.policy_statistics; // Derived catalog cache, not an editable difference.
    return fingerprint(content);
  };
  const hash = businessHash(values);
  // Related revisions may share a title, but not an entire identical record.
  return candidates.every(sibling => businessHash(sibling) !== hash);
}
module.exports = { canEditAnnualRevision };
