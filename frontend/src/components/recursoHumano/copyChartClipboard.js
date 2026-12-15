// Solicitar el portapapeles durante el clic, antes de la captura asíncrona.
// ClipboardItem permite entregar el PNG mediante una promesa.
export async function copyChartClipboard(createBlob) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('CLIPBOARD_UNAVAILABLE');
  }
  const png = Promise.resolve().then(createBlob).then((blob) => {
    if (!blob) throw new Error('EMPTY_CHART_IMAGE');
    return blob;
  });
  // Observar también el rechazo si write falla antes de consumir el PNG.
  png.catch(() => {});
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  await png;
}
