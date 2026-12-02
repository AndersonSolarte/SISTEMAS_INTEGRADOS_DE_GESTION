import React from 'react';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import OpenInNew from '@mui/icons-material/OpenInNew';

export default function OfficialWorkbookVersions({ versions = [] }) {
  if (!versions.length) return null;
  const current = Math.max(...versions.map(row => Number(row.version)));
  return <Box sx={{ mt: 2.5, border: '1px solid #e0e8ef', borderRadius: 2, overflow: 'hidden' }}>
    <Box sx={{ px: 2, py: 1.5, bgcolor: '#f6f9fc', borderBottom: '1px solid #e0e8ef' }}>
      <Typography fontWeight={800} fontSize={14}>Versiones del Excel oficial</Typography>
      <Typography fontSize={12} color="text.secondary">Cada versión contiene el plan completo. Las versiones anteriores se conservan.</Typography>
    </Box>
    {!versions.find(row => Number(row.version) === current)?.drive_file_id && <Alert severity="info">La versión {current} está guardada y pendiente de sincronizar con Drive. Puede reintentar con «Actualizar en Google Drive».</Alert>}
    {[...versions].sort((a, b) => b.version - a.version).map(row => <Stack key={row.id} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ px: 2, py: 1.5, borderTop: '1px solid #edf1f6' }}>
      <Chip size="small" label={`V${row.version}`} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, fontWeight: 800, bgcolor: Number(row.version) === current ? '#e0f3e8' : '#edf1f6' }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontSize={12.5} fontWeight={650} sx={{ overflowWrap: 'anywhere' }}>{row.file_name}</Typography>
        <Typography fontSize={11.5} color="text.secondary">{[row.created_at ? new Date(row.created_at).toLocaleString('es-CO') : null, Number(row.version) === current ? 'Versión vigente' : 'Versión anterior'].filter(Boolean).join(' · ')}</Typography>
      </Box>
      {row.drive_file_id ? <Button size="small" startIcon={<OpenInNew />} href={`https://drive.google.com/file/d/${encodeURIComponent(row.drive_file_id)}/view`} target="_blank" rel="noreferrer" sx={{ textTransform: 'none', flexShrink: 0 }}>Abrir en Drive</Button>
        : <Chip size="small" label="Pendiente de sincronizar" variant="outlined" sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }} />}
    </Stack>)}
  </Box>;
}
