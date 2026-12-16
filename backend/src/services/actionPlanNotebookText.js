// Preserve text written before the notebook was unified into one block.
const notebookText = notebook => ['text', 'commitments', 'conclusions']
  .map(key => typeof notebook?.[key] === 'string' ? notebook[key] : '')
  .filter(value => value.trim()).join('\n\n');
module.exports = { notebookText };
