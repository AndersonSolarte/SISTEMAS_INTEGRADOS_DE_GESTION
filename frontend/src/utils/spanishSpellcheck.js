// Apply on focus so dynamically mounted dialogs and autocomplete inputs are covered too.
export function enableSpanishSpellcheck(doc = document) {
  doc.documentElement.setAttribute('lang', 'es');
  doc.documentElement.setAttribute('spellcheck', 'true');
  const apply = event => {
    const target = event.target;
    if (!target?.matches) return;
    const input = target.closest('input, textarea, [contenteditable]');
    if (!input || (input.tagName === 'INPUT' && !['text', 'search'].includes(input.type))) return;
    if (input.hasAttribute('contenteditable') && !input.isContentEditable && input.getAttribute('contenteditable') === 'false') return;
    if (input.getAttribute('spellcheck') !== 'true') input.setAttribute('spellcheck', 'true');
    if (input.getAttribute('lang') !== 'es') input.setAttribute('lang', 'es');
  };
  doc.addEventListener('focusin', apply, true);
  doc.addEventListener('input', apply, true);
  doc.addEventListener('contextmenu', apply, true);
  if (doc.activeElement) apply({ target: doc.activeElement });
  return () => {
    doc.removeEventListener('focusin', apply, true);
    doc.removeEventListener('input', apply, true);
    doc.removeEventListener('contextmenu', apply, true);
  };
}
