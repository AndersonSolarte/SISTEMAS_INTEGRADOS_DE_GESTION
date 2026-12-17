import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ActivityTableViewport from './ActivityTableViewport';
import { activityTableContainerSx } from '../utils/useActivityTableSelection';

let tableRect;
let contentWidth;
beforeEach(() => {
  jest.useFakeTimers();
  tableRect = { left: 100, right: 700, top: 100, bottom: 1400, width: 600, height: 1300 };
  contentWidth = 1400;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => setTimeout(callback, 0));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => clearTimeout(id));
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return this.classList.contains('MuiTableContainer-root') ? tableRect
      : { left: 0, right: 1024, top: 0, bottom: this.getAttribute('role') === 'dialog' ? 640 : 768, width: 1024, height: 768 };
  });
  jest.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function () { return this.classList.contains('MuiTableContainer-root') ? contentWidth : 0; });
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function () { return this.classList.contains('MuiTableContainer-root') ? 600 : 0; });
});
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
const table = <table><tbody>{Array.from({ length: 40 }, (_, index) => <tr key={index}><td>Actividad {index + 1}</td></tr>)}</tbody></table>;
const barName = 'Desplazamiento horizontal de actividades';

test('keeps every activity and synchronizes a viewport-bottom horizontal bar with the native table', () => {
  const { container } = render(<ActivityTableViewport sx={activityTableContainerSx}>{table}</ActivityTableViewport>);
  const native = container.querySelector('.MuiTableContainer-root');
  const bar = screen.getByRole('region', { name: barName });
  expect(screen.getAllByRole('row')).toHaveLength(40);
  expect(bar).toHaveStyle({ top: '750px', left: '100px', width: '600px' });
  bar.scrollLeft = 360; fireEvent.scroll(bar);
  expect(native.scrollLeft).toBe(360);
  native.scrollLeft = 600; fireEvent.scroll(native);
  act(() => jest.runOnlyPendingTimers());
  expect(bar.scrollLeft).toBe(600);
  tableRect = { ...tableRect, bottom: 700 };
  fireEvent.scroll(window);
  act(() => jest.runOnlyPendingTimers());
  expect(bar).not.toBeVisible(); // Native bottom scrollbar is now in view.
});

test('does not show an extra scrollbar when all columns already fit', () => {
  contentWidth = 600;
  render(<ActivityTableViewport>{table}</ActivityTableViewport>);
  expect(screen.queryByRole('region', { name: barName })).not.toBeInTheDocument();
});

test('stays inside the owning dialog and uses its scroll viewport rather than covering the footer', () => {
  render(<div role="dialog" style={{ overflowY: 'auto' }}><ActivityTableViewport>{table}</ActivityTableViewport></div>);
  const bar = screen.getByRole('region', { name: barName });
  expect(bar.closest('[role="dialog"]')).toBe(screen.getByRole('dialog'));
  expect(bar).toHaveStyle({ top: '622px' });
});
