export function formatNotebookList(text, start = 0, end = start, numbered = false) {
  const from = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1;
  const adjustedEnd = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const next = text.indexOf('\n', adjustedEnd);
  const to = next < 0 ? text.length : next;
  const lines = text.slice(from, to).split('\n');
  let index = 0;
  const formatted = lines.map(line => {
    const content = line.replace(/^\s*(?:[•*-]|\d+[.)])\s+/, '');
    if (lines.length > 1 && !content.trim()) return '';
    index++;
    return `${numbered ? `${index}.` : '•'} ${content}`;
  }).join('\n');
  return { text: text.slice(0, from) + formatted + text.slice(to), start: from, end: from + formatted.length };
}

export function continueNotebookList(text, start, end = start) {
  if (start !== end) return null;
  const from = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1;
  const next = text.indexOf('\n', start);
  const to = next < 0 ? text.length : next;
  const listPrefix = /^([ \t]*)([•*-]|(\d+)[.)])[ \t]+/;
  let match = text.slice(from, start).match(listPrefix);
  if (!match) {
    const previousLines = text.slice(0, from).split('\n');
    previousLines.pop();
    for (let index = previousLines.length - 1; index >= 0; index--) {
      if (!previousLines[index].trim()) break;
      match = previousLines[index].match(listPrefix);
      if (match) break;
    }
  }
  if (!match) return null;
  const currentHasPrefix = listPrefix.test(text.slice(from, start));
  if (currentHasPrefix && !text.slice(from + match[0].length, to).trim()) {
    return { text: text.slice(0, from) + text.slice(to), start: from, end: from };
  }
  if (start !== to || !text.slice(from, start).trimEnd().endsWith('.')) return null;
  const prefix = match[1] + (match[3] ? `${Number(match[3]) + 1}.` : match[2]) + ' ';
  const insertion = '\n' + prefix;
  const position = start + insertion.length;
  return { text: text.slice(0, start) + insertion + text.slice(end), start: position, end: position };
}
