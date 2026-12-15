import React from 'react';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { AssignmentTurnedIn } from '@mui/icons-material';

export default function MonitoringCoverageCard({ coverage }) {
  return <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, bgcolor: '#f0fdfa', borderColor: '#99f6e4' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between">
        <Box>
          <Typography sx={{ fontWeight: 850, color: '#115e59' }}>Registro y seguimiento del plan</Typography>
          <Typography sx={{ color: '#0f766e', fontSize: 13, mt: 0.5 }}>{coverage.recorded} de {coverage.expected} valoraciones registradas · {coverage.completedActivities} actividades con seguimiento completo</Typography>
          <Typography sx={{ fontSize: 12, color: '#64748b', mt: 0.5 }}>Incluye los indicadores activos y los cortes aplicables a cada actividad, también los avances registrados en 0 %.</Typography>
          {coverage.pending?.length > 0 && <Box component="details" sx={{ mt: 1, color: '#92400e', fontSize: 12 }}>
            <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 700 }}>Ver valoraciones pendientes ({coverage.pending.length})</Box>
            <Box component="ul" sx={{ pl: 2.5, mb: 0 }}>{coverage.pending.map((label, index) => <li key={`${label}:${index}`}>{label}</li>)}</Box>
          </Box>}
        </Box>
        <Chip icon={<AssignmentTurnedIn />} label={coverage.complete ? 'Seguimiento registrado' : `${coverage.percent} % registrado`} sx={{ bgcolor: '#ccfbf1', color: '#115e59', fontWeight: 800 }} />
      </Stack>
    </Paper>;
}
