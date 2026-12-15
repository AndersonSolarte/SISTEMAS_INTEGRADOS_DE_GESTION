import { copyChartClipboard } from './copyChartClipboard';

let originalClipboard;
let originalItem;
beforeEach(() => {
  originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  originalItem = global.ClipboardItem;
  global.ClipboardItem = class { constructor(data) { this.data = data; } };
});
afterEach(() => {
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
  else delete navigator.clipboard;
  global.ClipboardItem = originalItem;
});

test('solicita copiar durante el clic aunque la captura filtrada tarde en terminar', async () => {
  let finish;
  const pending = new Promise((resolve) => { finish = resolve; });
  const capture = jest.fn(() => pending);
  const write = jest.fn(async ([item]) => { await item.data['image/png']; });
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write } });
  const result = copyChartClipboard(capture);
  expect(write).toHaveBeenCalledTimes(1);
  expect(capture).not.toHaveBeenCalled();
  await Promise.resolve();
  expect(capture).toHaveBeenCalledTimes(1);
  const blob = new Blob(['filtered chart'], { type: 'image/png' });
  finish(blob);
  await result;
  expect(await write.mock.calls[0][0][0].data['image/png']).toBe(blob);
});

test('propaga un bloqueo real del navegador sin anunciar éxito', async () => {
  const error = new DOMException('Denied', 'NotAllowedError');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: jest.fn().mockRejectedValue(error) } });
  await expect(copyChartClipboard(async () => new Blob(['png']))).rejects.toBe(error);
});

test('rechaza una captura vacía', async () => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: jest.fn(async ([item]) => { await item.data['image/png']; }) } });
  await expect(copyChartClipboard(async () => null)).rejects.toThrow('EMPTY_CHART_IMAGE');
});
