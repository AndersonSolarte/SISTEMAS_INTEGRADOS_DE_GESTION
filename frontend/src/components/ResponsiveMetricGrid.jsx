import React from 'react';
import { Box } from '@mui/material';

// Use the available content width, including when the sidebar changes size.
export default function ResponsiveMetricGrid({ children, columns = 4, minCardWidth = 220 }) {
  const fullWidth = columns * minCardWidth + (columns - 1) * 16;
  return (
    <Box sx={{ containerType: 'inline-size', containerName: 'metric-grid', width: '100%', minWidth: 0 }}>
      <Box sx={{
        display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)',
        '& > *': { minWidth: 0 },
        [`@container metric-grid (min-width: ${minCardWidth * 2 + 16}px)`]: {
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'
        },
        ...(columns === 5 ? {
          [`@container metric-grid (min-width: ${minCardWidth * 3 + 32}px)`]: {
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))'
          }
        } : {}),
        [`@container metric-grid (min-width: ${fullWidth}px)`]: {
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          '& > :last-child': { gridColumn: 'auto' }
        }
      }}>{children}</Box>
    </Box>
  );
}
