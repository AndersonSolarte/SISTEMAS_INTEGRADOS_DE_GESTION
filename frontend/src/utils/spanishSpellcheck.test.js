import { enableSpanishSpellcheck } from './spanishSpellcheck';

test('Spanish spelling applies to dynamic fields, including autocomplete and editable content', () => {
  const cleanup = enableSpanishSpellcheck(document);
  const original = document.createElement('div');
  original.innerHTML = '<input spellcheck="false"><input type="search"><textarea></textarea><div contenteditable="true" tabindex="0"></div><input type="password"><input type="email">';
  document.body.appendChild(original);
  [...original.children].forEach(field => field.dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
  [...original.children].slice(0, 4).forEach(field => {
    expect(field.getAttribute('spellcheck')).toBe('true');
    expect(field.getAttribute('lang')).toBe('es-CO');
  });
  [...original.children].slice(4).forEach(field => expect(field.hasAttribute('spellcheck')).toBe(false));
  cleanup();
  original.remove();
});
