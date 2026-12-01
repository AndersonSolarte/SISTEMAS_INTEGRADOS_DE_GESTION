// Apply on focus so dynamically mounted dialogs and autocomplete inputs are covered too.
export function enableSpanishSpellcheck(doc = document) {
  doc.documentElement.setAttribute('lang', 'es-CO');
  doc.documentElement.setAttribute('spellcheck', 'true');
  const apply = event => {
    const target = event.target;
    if (!target?.matches) return;
    const input = target.closest('input, textarea, [contenteditable]');
    if (!input || (input.tagName === 'INPUT' && !['text', 'search'].includes(input.type))) return;
    if (input.hasAttribute('contenteditable') && !input.isContentEditable && input.getAttribute('contenteditable') === 'false') return;
    input.setAttribute('spellcheck', 'true');
    input.setAttribute('lang', 'es-CO');
  };
  doc.addEventListener('focusin', apply);
  if (doc.activeElement) apply({ target: doc.activeElement });
  return () => doc.removeEventListener('focusin', apply);
}
