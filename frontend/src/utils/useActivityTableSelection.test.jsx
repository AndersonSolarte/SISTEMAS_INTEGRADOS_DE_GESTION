import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import useActivityTableSelection from './useActivityTableSelection';

function Example({ plan = 'plan-a' }) {
  const selection = useActivityTableSelection(plan);
  return <table><tbody>{['a', 'a', 'b'].map((id, index) =>
    <tr key={index} data-testid={`row-${index}`} {...selection.rowProps(id)}><td>
      <button onClick={() => selection.select(id)}>Editar {index}</button>
    </td></tr>)}</tbody></table>;
}

test('selects every indicator row and keeps the selection after leaving or focusing an action', () => {
  render(<Example />);
  fireEvent.mouseEnter(screen.getByTestId('row-0'));
  expect(screen.getByTestId('row-1')).toHaveAttribute('data-activity-hovered', 'true');
  fireEvent.click(screen.getByText('Editar 0'));
  fireEvent.mouseLeave(screen.getByTestId('row-0'));
  expect(screen.getByTestId('row-0')).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByTestId('row-1')).toHaveAttribute('aria-selected', 'true');
  fireEvent.mouseEnter(screen.getByTestId('row-2'));
  expect(screen.getByTestId('row-0')).toHaveAttribute('aria-selected', 'true');
  fireEvent.keyDown(screen.getByTestId('row-2'), { key: 'Enter' });
  expect(screen.getByTestId('row-0')).toHaveAttribute('aria-selected', 'false');
  expect(screen.getByTestId('row-2')).toHaveAttribute('aria-selected', 'true');
});

test('does not select the same activity identifier in another plan', () => {
  const { rerender } = render(<Example />);
  fireEvent.click(screen.getByTestId('row-0'));
  rerender(<Example plan="plan-b" />);
  expect(screen.getByTestId('row-0')).toHaveAttribute('aria-selected', 'false');
});
