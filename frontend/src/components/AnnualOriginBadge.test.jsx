import React from 'react';
import { render, screen } from '@testing-library/react';
import AnnualOriginBadge from './AnnualOriginBadge';

test('shows the source year and removes the temporary mark when the API no longer returns it', () => {
  const { rerender } = render(<AnnualOriginBadge item={{ annual_origin_badge: { source_year: 2026 } }} />);
  expect(screen.getByText('Proviene de 2026')).toBeVisible();
  rerender(<AnnualOriginBadge item={{}} />);
  expect(screen.queryByText('Proviene de 2026')).not.toBeInTheDocument();
  rerender(<AnnualOriginBadge item={{ annual_origin_badge: { source_year: 2027 } }} />);
  expect(screen.getByText('Proviene de 2027')).toBeVisible();
});
