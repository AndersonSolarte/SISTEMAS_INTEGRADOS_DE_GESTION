const equal = (left, right) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

// Compare the editable form, not the defaults/aliases added while serializing it.
export function activityChangeEditPayload(payload, initial, current) {
  if (!initial) return payload;
  const result = { code: payload.code, expected_proposal_revision: payload.expected_proposal_revision,
    expected_item_version: payload.expected_item_version, justification: payload.justification };
  const custom = {};
  const dirtyCustom = new Set([...new Set([...Object.keys(initial.custom_values || {}), ...Object.keys(current.custom_values || {})])].filter(key => !equal(initial.custom_values?.[key], current.custom_values?.[key])));
  for (const key of dirtyCustom) custom[key] = Object.hasOwn(payload.custom_values || {}, key) ? payload.custom_values[key] : null;
  for (const key of ['activity', 'indicator', 'target', 'indicator_type', 'starts_on', 'ends_on', 'co_responsibles', 'strategic_element_id', 'responsible_catalog_item_id']) {
    if (!equal(initial[key], current[key]) && Object.hasOwn(payload, key)) result[key] = payload[key];
  }
  if ([...dirtyCustom].some(key => key.startsWith('structure_level_'))) result.strategic_element_id = payload.strategic_element_id;
  const indicatorDirty = [...dirtyCustom].some(key => /^(indicador|meta)(Resultado|Logro|Impacto)/.test(key));
  if (indicatorDirty) {
    for (const key of ['indicator', 'target', 'indicator_type']) {
      if (!equal(payload[key], initial[key])) {
        result[key] = payload[key];
        if (Object.hasOwn(payload.custom_values || {}, key)) custom[key] = payload.custom_values[key];
      }
    }
  }
  if (Object.keys(custom).length) result.custom_values = custom;
  return result;
}
