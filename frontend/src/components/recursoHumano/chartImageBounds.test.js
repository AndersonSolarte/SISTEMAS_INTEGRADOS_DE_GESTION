import { chartImageBounds } from './chartImageBounds';

const blank = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) });
const ink = (image, x, y, value = 30) => image.data.set([value, value, value, 255], (y * image.width + x) * 4);

test('elimina el espacio blanco lateral y conserva el último período y sus etiquetas', () => {
  const image = blank(1200, 500);
  ink(image, 20, 10);
  ink(image, 690, 450);
  expect(chartImageBounds(image, 8)).toEqual({ x: 12, y: 2, width: 687, height: 457 });
});

test('conserva la cuadrícula y limita los márgenes a la imagen original', () => {
  const image = blank(100, 100);
  ink(image, 0, 0, 226);
  ink(image, 99, 99);
  expect(chartImageBounds(image, 24)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
});

test('una imagen vacía mantiene sus dimensiones', () => {
  expect(chartImageBounds(blank(50, 20))).toEqual({ x: 0, y: 0, width: 50, height: 20 });
});
