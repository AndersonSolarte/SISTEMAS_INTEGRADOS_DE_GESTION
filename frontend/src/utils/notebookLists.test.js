import { formatNotebookList, continueNotebookList } from './notebookLists';
test('numbers selected lines without changing the surrounding text or duplicating bullets', () => {
  const text = 'Encabezado\n• Primer punto\n• Segundo punto\nFinal';
  const start = text.indexOf('•');
  const end = text.indexOf('\nFinal');
  expect(formatNotebookList(text, start, end, true).text).toBe('Encabezado\n1. Primer punto\n2. Segundo punto\nFinal');
});
test('Enter continues numbered and bullet lists, exits empty points and leaves prose alone', () => {
  expect(continueNotebookList('1. Revisar.', 11).text).toBe('1. Revisar.\n2. ');
  expect(continueNotebookList('9. Verificar', 12)).toBeNull();
  expect(continueNotebookList('9. Verificar.', 13).text).toBe('9. Verificar.\n10. ');
  expect(continueNotebookList('• Revisar.', 10).text).toBe('• Revisar.\n• ');
  expect(continueNotebookList('1. Revisar\n2. ', 14)).toEqual({ text: '1. Revisar\n', start: 11, end: 11 });
  expect(continueNotebookList('Párrafo normal.', 15)).toBeNull();
  expect(continueNotebookList('1. Revisar', 0, 10)).toBeNull();
});

test('continues the same annotation across lines until its final period', () => {
  for (const prefix of ['• ', '3. ']) {
    const unfinished = prefix + 'Revisar el informe';
    expect(continueNotebookList(unfinished, unfinished.length)).toBeNull();
    const completed = unfinished + '\ny validar los soportes.';
    const marker = prefix === '• ' ? '• ' : '4. ';
    expect(continueNotebookList(completed, completed.length).text).toBe(completed + '\n' + marker);
  }
  expect(continueNotebookList('• Revisar. texto', 10)).toBeNull();
  expect(continueNotebookList('• Revisar\n\nTexto.', 18)).toBeNull();
});
test('adds bullets to the first line and preserves decimal values', () => {
  expect(formatNotebookList('Avance 1.25 %', 0, 0).text).toBe('• Avance 1.25 %');
  expect(formatNotebookList('1. Revisar\n2. Validar', 0, 22).text).toBe('• Revisar\n• Validar');
});
