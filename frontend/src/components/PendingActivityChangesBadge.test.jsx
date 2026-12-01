import React from 'react';
import { render, screen } from '@testing-library/react';
import PendingActivityChangesBadge from './PendingActivityChangesBadge';

test('badge shows pending activity count and disappears after approval', () => {
  const { container, rerender } = render(<PendingActivityChangesBadge count={2} />);
  expect(screen.getByText('Retroalimentación pendiente (2)')).toBeTruthy();
  rerender(<PendingActivityChangesBadge count={1} />);
  expect(screen.getByText('Retroalimentación pendiente (1)')).toBeTruthy();
  rerender(<PendingActivityChangesBadge count={0} />);
  expect(container).toBeEmptyDOMElement();
});
