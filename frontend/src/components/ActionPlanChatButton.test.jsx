import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ActionPlanChatButton, { actionPlanChatSafeAreaSx } from './ActionPlanChatButton';

const rectangle = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON: () => ({}) });
let tableBox;
beforeEach(() => {
  tableBox = rectangle(0, 600, 1000, 220);
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    if (this.classList.contains('MuiFab-root')) return rectangle(900, 720, 56, 56);
    if (this.classList.contains('MuiTableContainer-root')) return tableBox;
    return rectangle(0, 0, 0, 0);
  });
});
afterEach(() => jest.restoreAllMocks());

test('legacy layout imports remain compatible without adding any margin or padding', () => {
  expect(actionPlanChatSafeAreaSx).toEqual({});
});

function Page({ table = true }) {
  return <div data-testid="page">
    {table && <div className="MuiTableContainer-root"><table><tbody><tr><td>Actividad completa</td></tr></tbody></table></div>}
    <ActionPlanChatButton onClick={() => {}} />
  </div>;
}

test('hides only the chat during a table collision and restores it after scrolling without changing page spacing', async () => {
  const { container } = render(<Page />);
  const button = container.querySelector('[aria-label="Abrir chat del plan"]');
  expect(button).toHaveStyle({ visibility: 'hidden' });
  expect(button).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Abrir chat del plan' })).toBeNull();
  expect(getComputedStyle(screen.getByTestId('page')).paddingRight).not.toBe('76px');
  expect(screen.getByText('Actividad completa')).toBeVisible();
  tableBox = rectangle(0, 300, 1000, 200);
  fireEvent.scroll(screen.getByTestId('page'));
  await waitFor(() => expect(button).toHaveStyle({ visibility: 'visible' }));
  expect(button).not.toBeDisabled();
  tableBox = rectangle(0, 600, 1000, 220);
  fireEvent.resize(window);
  await waitFor(() => expect(button).toHaveStyle({ visibility: 'hidden' }));
});

test('new table content triggers collision detection and a horizontal gap does not hide the chat', async () => {
  const { rerender } = render(<Page table={false} />);
  const button = screen.getByRole('button', { name: 'Abrir chat del plan' });
  expect(button).toBeVisible();
  rerender(<Page />);
  await waitFor(() => expect(button).toHaveStyle({ visibility: 'hidden' }));
  tableBox = rectangle(0, 600, 800, 220);
  fireEvent.scroll(window);
  await waitFor(() => expect(button).toHaveStyle({ visibility: 'visible' }));
});
