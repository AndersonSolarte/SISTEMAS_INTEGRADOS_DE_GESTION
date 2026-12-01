import React from 'react';
import { Chip } from '@mui/material';

export default function PendingActivityChangesBadge({ count }) {
  const pending = Number(count) || 0;
  if (pending <= 0) return null;
  return <Chip size="small" label={`Retroalimentación pendiente (${pending})`}
    sx={{ mt: 1, alignSelf: 'flex-start', bgcolor: '#fff3d6', color: '#805412', border: '1px solid #edcf91', fontWeight: 800,
      animation: 'pendingFeedbackGlow 2.4s ease-in-out infinite',
      '@keyframes pendingFeedbackGlow': { '0%, 100%': { bgcolor: '#fff3d6', boxShadow: '0 0 0 0 rgba(184,121,23,0)' }, '50%': { bgcolor: '#ffe3a0', boxShadow: '0 0 0 3px rgba(184,121,23,0.15)' } },
      '&::before': { content: '""', width: 7, height: 7, ml: 1.2, borderRadius: '50%', bgcolor: '#b87917', animation: 'pendingActivityPulse 2.4s ease-in-out infinite' },
      '@keyframes pendingActivityPulse': { '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
      '@media (prefers-reduced-motion: reduce)': { animation: 'none', '&::before': { animation: 'none' } } }} />;
}
