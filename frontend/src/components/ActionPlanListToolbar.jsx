import React from 'react';
import { Box, Button, Chip, InputAdornment, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import CorporateFare from '@mui/icons-material/CorporateFare';
import FilterList from '@mui/icons-material/FilterList';
import GridView from '@mui/icons-material/GridView';
import Search from '@mui/icons-material/Search';
import TableRows from '@mui/icons-material/TableRows';

export default function ActionPlanListToolbar({ query, onQuery, status, onStatus, view, onView, options, count, total, year }) {
  const filtered = Boolean(query || status !== 'all');
  return <Box sx={{ p: { xs: 2, md: 2.5 }, bgcolor: '#f8fafd', borderBottom: '1px solid #e0e7f1' }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={1.5} mb={2.25}>
      <Stack direction="row" spacing={1.25} alignItems="center">
        <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: '#e9f0fd', color: '#315fa4', display: 'grid', placeItems: 'center', flexShrink: 0 }}><CorporateFare /></Box>
        <Box>
          <Typography component="h2" sx={{ fontSize: { xs: 16, md: 18 }, fontWeight: 850, color: '#203650' }}>Planes de Acción por Dependencia</Typography>
          <Typography sx={{ fontSize: 12.5, color: '#6a7b91', mt: 0.35 }}>Vigencia {year} · {count} de {total} dependencias</Typography>
        </Box>
      </Stack>
      {filtered && <Button size="small" onClick={() => { onQuery(''); onStatus('all'); }} sx={{ textTransform: 'none', alignSelf: { xs: 'flex-start', sm: 'center' } }}>Limpiar filtros</Button>}
    </Stack>
    <Stack direction={{ xs: 'column', lg: 'row' }} gap={1.5} alignItems={{ lg: 'center' }}>
      <TextField size="small" value={query} onChange={event => onQuery(event.target.value)} label="Buscar plan o responsable"
        placeholder="Dependencia, código, nombre, cédula o correo…" inputProps={{ spellCheck: true, lang: 'es-CO' }}
        InputProps={{ startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 20, color: '#71829a' }} /></InputAdornment> }}
        sx={{ flex: 1, minWidth: 0, bgcolor: '#fff', '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
      <TextField select size="small" label="Estado del plan" value={status} onChange={event => onStatus(event.target.value)}
        InputProps={{ startAdornment: <InputAdornment position="start"><FilterList sx={{ fontSize: 19, color: '#71829a' }} /></InputAdornment> }}
        sx={{ width: { xs: '100%', lg: 300 }, bgcolor: '#fff', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
        {options.map(option => <MenuItem key={option.value} value={option.value} sx={{ fontSize: 13 }}>{option.label} ({option.count})</MenuItem>)}
      </TextField>
      <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, next) => { if (next) onView(next); }} aria-label="Vista de los planes"
        sx={{ bgcolor: '#eef3fa', p: 0.4, borderRadius: 2, alignSelf: { xs: 'flex-start', lg: 'auto' }, '& .MuiToggleButton-root': { border: 0, borderRadius: '10px !important', textTransform: 'none', px: 1.75, fontWeight: 750, gap: 0.75, color: '#657b99', '&.Mui-selected': { bgcolor: '#fff', color: '#2559ad', boxShadow: '0 2px 6px rgba(36,65,110,.12)', '&:hover': { bgcolor: '#fff' } } } }}>
        <ToggleButton value="cards"><GridView sx={{ fontSize: 18 }} />Tarjetas</ToggleButton>
        <ToggleButton value="table"><TableRows sx={{ fontSize: 18 }} />Tabla</ToggleButton>
      </ToggleButtonGroup>
    </Stack>
    <Stack direction="row" flexWrap="wrap" gap={0.75} mt={1.75}>
      {options.filter(option => ['all', 'pending_feedback', 'active', 'monitoring'].includes(option.value)).map(option => <Chip key={option.value} size="small"
        label={`${option.value === 'all' ? 'Todos' : option.label} · ${option.count}`} onClick={() => onStatus(option.value)}
        sx={{ fontSize: 11.5, fontWeight: 700, border: '1px solid', borderColor: status === option.value ? '#abc2e8' : '#e0e7f0',
          bgcolor: status === option.value ? '#e7effc' : '#fff', color: status === option.value ? '#28579b' : '#697b91' }} />)}
    </Stack>
  </Box>;
}
