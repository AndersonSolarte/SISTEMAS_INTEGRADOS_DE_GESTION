const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const { notebookText } = require('./actionPlanNotebookText');

function notebookPoints(text) {
  const source = String(text || '').replace(/\r\n?/g, '\n').trim();
  if (!source) return [];
  const matches = [...source.matchAll(/(?:^|\s)(\d{1,3})[.)](?:[ \t]+|(?=[^\d\s])|(?=\n|$))/g)];
  const lineMatches = matches.filter(match => {
    const start = match.index + (/\s/.test(match[0][0]) ? 1 : 0);
    return !source.slice(source.lastIndexOf('\n', start - 1) + 1, start).trim();
  });
  const inlineSequence = matches.length > 1 && matches.every((match, index) => Number(match[1]) === index + 1);
  const bullets = [...source.matchAll(/(?:^|\n)[ \t]*[•*-](?:[ \t]+|(?=\n|$))/g)].map(match => ({ index: match.index, 0: match[0], bullet: true }));
  const markers = [...(inlineSequence ? matches : lineMatches), ...bullets].sort((a, b) => a.index - b.index);
  const points = [];
  if (markers.length) {
    const introduction = source.slice(0, markers[0].index).trim();
    if (introduction) points.push({ number: null, text: introduction });
    markers.forEach((match, index) => {
      const body = source.slice(match.index + match[0].length, markers[index + 1]?.index ?? source.length).trim();
      if (body) points.push({ number: match.bullet ? null : Number(match[1]), ...(match.bullet ? { bullet: true } : {}), text: body });
    });
  } else source.split(/\n\s*\n/).filter(part => part.trim()).forEach(part => points.push({ number: null, text: part.trim() }));
  return points.map((point, index) => ({ id: `note-${index + 1}`, ...point }));
}

function normalizeNoteEdits(points, edits) {
  if (!Array.isArray(edits) || edits.length !== points.length || new Set(edits.map(entry => entry?.id)).size !== points.length) return null;
  const byId = new Map(edits.map(entry => [entry?.id, entry?.text]));
  const numericTokens = text => (text.match(/\d+(?:[.,:/%-]\d+)*/g) || []).sort().join('|');
  const normalized = points.map(point => ({ id: point.id, text: byId.get(point.id) }));
  if (normalized.some((edit, index) => typeof edit.text !== 'string' || !edit.text.trim() || numericTokens(edit.text) !== numericTokens(points[index].text))) return null;
  return normalized;
}

function notebookSections(notebook = {}) {
  return notebookPoints(notebookText(notebook)).map(point => ({ ...point, section: 'notes' }));
}

function notebookConclusions(points, edits = null, recommendations = []) {
  const byId = new Map((edits || []).map(entry => [entry.id, entry.text]));
  const paragraph = text => escape(text).replace(/\n/g, '<br>');
  const content = '<h3>Conclusiones / Compromisos</h3>' + points.map(point => `<p>${point.bullet ? '<strong>•</strong> ' : point.number === null ? '' : `<strong>${point.number}.</strong> `}${paragraph(byId.get(point.id) || point.text)}</p>`).join('');
  return content
    + (recommendations.length ? '<h3>Recomendaciones ejecutivas para consideración</h3><ul>' + recommendations.map(text => `<li>${paragraph(text)}</li>`).join('') + '</ul>' : '');
}

module.exports = { notebookPoints, notebookSections, normalizeNoteEdits, notebookConclusions };
