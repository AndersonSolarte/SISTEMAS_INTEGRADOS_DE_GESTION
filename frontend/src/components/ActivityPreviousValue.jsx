import React from 'react';
import { Box, Chip, Typography } from '@mui/material';

export default function ActivityPreviousValue({ change }) {
  if (!change) return null;
  const value = change.before;
  return <Box sx={{ mb: 1.5 }}>
    <Chip size="small" label="Anterior" sx={{ bgcolor: '#fff4cc', color: '#80621d', mb: 0.5 }} />
    <Typography sx={{ fontSize: 13, color: 'text.secondary', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
      {value == null || value === '' ? 'Sin valor' : typeof value === 'object' ? JSON.stringify(value) : String(value)}
    </Typography>
    <Chip size="small" label="Nuevo" sx={{ bgcolor: '#e1f3e8', color: '#286849', mt: 1, fontWeight: 700 }} />
  </Box>;
}
