import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { AssignmentTurnedInOutlined, Refresh } from '@mui/icons-material';
import service from '../services/strategicPlanningService';

const labels = { queued: 'En cola', processing: 'Procesando', retrying: 'Reintento pendiente', pending_review: 'Requiere revisión' };
export default function AnnualProjectionStatus({ pedId, role, onResolved }) {
  const [data, setData] = useState({ rows: [], total: 0 });
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const currentPed = useRef(pedId);
  currentPed.current = pedId;
  const enabled = Boolean(pedId && ['administrador', 'planeacion_efectividad'].includes(role));
  const load = useCallback(async () => {
    if (!enabled || currentPed.current !== pedId) return;
    const requestId = ++sequence.current;
    try { const response = await service.annualProjections(pedId); if (requestId === sequence.current && currentPed.current === pedId) { setData(response.data); setError(''); } }
    catch (_) { if (requestId === sequence.current && currentPed.current === pedId) setError('No se pudo consultar el estado de los traslados entre vigencias.'); }
  }, [pedId, enabled]);
  useEffect(() => {
    setData({ rows: [], total: 0 }); setSelected(null); setOpen(false);
    if (!enabled) return undefined;
    load();
    const timer = setInterval(() => { if (document.visibilityState !== 'hidden') load(); }, 30000);
    const activeSequence = sequence;
    return () => { activeSequence.current++; clearInterval(timer); };
  }, [enabled, load]);
  const resolve = async decision => {
    setBusy(true); setError('');
    try { await service.reviewAnnualProjection(selected.id, decision); setSelected(null); await load(); onResolved?.(); }
    catch (failure) { setError(failure.response?.data?.message || 'No se pudo completar la revisión.'); }
    finally { setBusy(false); }
  };
  if (!enabled || (!data.total && !error)) return null;
  return <Box sx={{ my: 2 }}>
    <Alert severity={error ? 'warning' : 'info'} icon={<AssignmentTurnedInOutlined />} action={<Button onClick={() => setOpen(true)} size="small">Ver pendientes</Button>}>
      {error || `${data.total} traslados entre vigencias pendientes de procesamiento o revisión.`}
    </Alert>
    <Dialog open={open} onClose={() => !busy && setOpen(false)} fullWidth maxWidth="md">
      <DialogTitle>Traslados entre vigencias</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
        {selected ? <Stack spacing={2}>
          <Typography fontWeight={800}>{selected.source_plan_code} · {selected.source_year} → {selected.target_year}</Typography>
          <Alert severity="info">La actividad se incorporará como una fila nueva. Las actividades existentes y sus seguimientos se conservan.</Alert>
          {[['Actividad', selected.projection.activity], ['Indicador', selected.projection.indicator], ['Meta', selected.projection.target],
            ['Fecha inicio', selected.projection.starts_on], ['Fecha fin', selected.projection.ends_on],
            ...Object.entries(selected.projection.custom_values || {}).map(([key, value]) => [selected.schema_fields?.find(field => field.key === key)?.label || key, value])]
            .filter(([, value]) => value !== null && value !== undefined && value !== '').map(([label, value], index) => <Box key={`${label}-${index}`}>
              <Typography variant="caption" color="text.secondary">{label}</Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</Typography>
            </Box>)}
          {role === 'planeacion_efectividad' ? <Stack direction="row" spacing={1}>
            <Button variant="contained" disabled={busy} onClick={() => resolve('approve')}>Aprobar incorporación</Button>
            <Button color="error" disabled={busy} onClick={() => resolve('reject')}>Descartar traslado</Button>
          </Stack> : <Alert severity="info">Planeación y Efectividad debe aprobar o descartar esta incorporación.</Alert>}
        </Stack> : <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Los reintentos se realizan automáticamente. Los planes oficiales requieren revisión antes de incorporar actividades.</Typography>
          <TableContainer><Table size="small"><TableHead><TableRow>
            <TableCell>Plan de origen</TableCell><TableCell>Vigencias</TableCell><TableCell>Estado</TableCell><TableCell>Detalle</TableCell><TableCell />
          </TableRow></TableHead><TableBody>{data.rows.map(row => <TableRow key={row.id}>
            <TableCell>{row.source_plan_code}</TableCell><TableCell>{row.source_year} → {row.target_year}</TableCell>
            <TableCell><Chip size="small" label={labels[row.status] || row.status} color={row.status === 'pending_review' ? 'warning' : 'default'} /></TableCell>
            <TableCell>{row.last_error || row.snapshot.activity}</TableCell>
            <TableCell>{row.status === 'pending_review' && <Button size="small" onClick={() => setSelected(row)}>Revisar</Button>}</TableCell>
          </TableRow>)}</TableBody></Table></TableContainer>
          {!data.total && <Typography>Sin traslados pendientes.</Typography>}
          {data.total > data.rows.length && <Typography variant="caption">Mostrando {data.rows.length} de {data.total}. Al resolverlos se mostrarán los siguientes.</Typography>}
        </>}
      </DialogContent>
      <DialogActions>
        {selected && <Button disabled={busy} onClick={() => setSelected(null)}>Volver al listado</Button>}
        <Button startIcon={<Refresh />} disabled={busy} onClick={load}>Actualizar</Button>
        <Button disabled={busy} onClick={() => setOpen(false)}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  </Box>;
}
