import { enableSpanishSpellcheck } from './spanishSpellcheck';

test('Spanish spelling applies to dynamic fields, including autocomplete and editable content', () => {
  const cleanup = enableSpanishSpellcheck(document);
  const original = document.createElement('div');
  original.innerHTML = '<input spellcheck="false"><input type="search"><textarea></textarea><div contenteditable="true" tabindex="0"></div><input type="password"><input type="email">';
  document.body.appendChild(original);
  [...original.children].forEach(field => field.dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
  [...original.children].slice(0, 4).forEach(field => {
    expect(field.getAttribute('spellcheck')).toBe('true');
    expect(field.getAttribute('lang')).toBe('es');
  });
  [...original.children].slice(4).forEach(field => expect(field.hasAttribute('spellcheck')).toBe(false));
  cleanup();
  original.remove();
});

test('native suggestions remain available on right click without blocking the menu', () => {
  const cleanup = enableSpanishSpellcheck(document);
  const field = document.createElement('textarea');
  document.body.appendChild(field);
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  field.dispatchEvent(event);
  expect(field.getAttribute('spellcheck')).toBe('true');
  expect(event.defaultPrevented).toBe(false);
  cleanup();
  field.remove();
});

test('nested rich text and controls stopping focus propagation still receive Spanish spelling', () => {
  const cleanup = enableSpanishSpellcheck(document);
  const editor = document.createElement('div');
  editor.setAttribute('contenteditable', 'true');
  const child = document.createElement('span');
  child.textContent = 'Texto con ortogarfia';
  editor.appendChild(child);
  document.body.appendChild(editor);
  child.addEventListener('focusin', event => event.stopPropagation());
  child.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  expect(editor.getAttribute('spellcheck')).toBe('true');
  expect(editor.getAttribute('lang')).toBe('es');
  expect(child.textContent).toBe('Texto con ortogarfia');
  cleanup();
  editor.remove();
});

test('typing keeps native spelling enabled without rewriting the text or adding messages', () => {
  const cleanup = enableSpanishSpellcheck(document);
  const field = document.createElement('textarea');
  field.value = 'Revisar la ortogarfia de la activiadd';
  field.setAttribute('spellcheck', 'false');
  document.body.appendChild(field);
  const elements = document.body.childElementCount;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  expect(field.getAttribute('spellcheck')).toBe('true');
  expect(field.getAttribute('lang')).toBe('es');
  expect(field.value).toBe('Revisar la ortogarfia de la activiadd');
  expect(document.body.childElementCount).toBe(elements);
  cleanup();
  field.remove();
});
