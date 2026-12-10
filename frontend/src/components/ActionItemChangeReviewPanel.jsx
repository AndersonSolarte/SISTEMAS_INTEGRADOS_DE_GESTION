import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import RateReviewOutlined from '@mui/icons-material/RateReviewOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import { useSnackbar } from 'notistack';
import strategicPlanningService from '../services/strategicPlanningService';

export default function ActionItemChangeReviewPanel({ planId, user, refreshKey, onRequestsChange, onEdit, onApproved, editingItemId, editor }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [approving, setApproving] = useState(null);
  const [retry, setRetry] = useState(0);
  const { enqueueSnackbar } = useSnackbar();
  const allowed = ['administrador', 'planeacion_efectividad'].includes(user?.role);
  const focusRequest = new URLSearchParams(window.location.search).get('activityChange');
  const focusRevision = new URLSearchParams(window.location.search).get('changeRevision');
  useEffect(() => {
    if (!allowed || !planId) return;
    let current = true;
    setLoading(true);
    setError('');
    strategicPlanningService.listItemChanges(planId).then(response => {
      if (current) { setRequests(response.data || []); onRequestsChange?.(response.data || []); setError(''); }
    }).catch(err => { if (current) setError(err.response?.data?.message || 'No se pudieron cargar las revisiones.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [planId, allowed, refreshKey, onRequestsChange, focusRequest, focusRevision, retry]);
  useEffect(() => {
    if (!focusRequest || !requests.length) return;
    const timer = setTimeout(() => document.getElementById('activity-change-' + focusRequest)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 100);
    return () => clearTimeout(timer);
  }, [focusRequest, requests]);
  if (!allowed) return null;
  const pending = requests.filter(request => request.status === 'pending' && String(request.action_plan_id) === String(planId));
  const loadError = error && <Alert severity="error" sx={{ my: 2 }} action={<Button color="inherit" size="small" disabled={loading} onClick={() => setRetry(value => value + 1)}>Reintentar</Button>}>{error} Puede reintentar la consulta sin modificar las actividades.</Alert>;
  if (!pending.length) return loadError || null;
  const approve = async request => {
    setApproving(request.id);
    try {
      const response = await strategicPlanningService.approveItemChange(planId, request.action_item_id, request.id, request.revision);
      enqueueSnackbar('Versión definitiva aprobada. La actividad ya está actualizada para todos.', { variant: 'success' });
      if (!response.data?.email_delivery?.success) enqueueSnackbar('La aprobación quedó guardada; no se confirmó el correo de evidencia.', { variant: 'warning' });
      if (response.data?.workbook_sync?.synchronized === false) enqueueSnackbar('La actividad se aprobó. La nueva versión del Excel está pendiente de sincronizar en Drive.', { variant: 'warning' });
      await onApproved?.();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'No fue posible aprobar la revisión.', { variant: 'error' });
      await onApproved?.();
    } finally { setApproving(null); }
  };
  return <Paper variant="outlined" sx={{ borderRadius: 3, my: 2.5, borderColor: '#dce5ef', overflow: 'hidden', boxShadow: '0 4px 18px rgba(31,55,87,.035)' }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={2}
      sx={{ px: { xs: 2, md: 3 }, py: 2.25, bgcolor: '#f7f9fc', borderBottom: '1px solid #e3eaf2' }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box sx={{ width: 42, height: 42, flexShrink: 0, borderRadius: 2, bgcolor: '#e9effb', color: '#355eaa', display: 'grid', placeItems: 'center' }}><RateReviewOutlined /></Box>
        <Box>
          <Typography component="h2" sx={{ fontWeight: 800, fontSize: { xs: 15, sm: 17 }, color: '#24364e' }}>Revisión de cambios de actividades</Typography>
          <Typography sx={{ fontSize: 12.5, color: '#65758b', mt: 0.4 }}>La versión oficial se conserva hasta la aprobación de Planeación y Efectividad.</Typography>
        </Box>
      </Stack>
      <Stack direction="row" spacing={1} alignItems="center">
        {loading && <CircularProgress size={18} />}
        <Chip size="small" label={`${pending.length} ${pending.length === 1 ? 'pendiente' : 'pendientes'}`} sx={{ bgcolor: '#fff1d5', color: '#885c18', fontWeight: 750, border: '1px solid #f0d8a8' }} />
      </Stack>
    </Stack>
    <Box sx={{ p: { xs: 1.5, md: 2.5 }, bgcolor: '#fcfdff' }}>
    {loadError}
    <Stack spacing={1.5}>
    {pending.map(request => <Paper key={request.id} id={'activity-change-' + request.id} variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 2, scrollMarginTop: 140, borderColor: String(editingItemId) === String(request.action_item_id) ? '#9bb9e0' : '#e0e7ef', transition: 'border-color .2s', '&:hover': { borderColor: '#b8c9df' } }}>
      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} mb={1.25}>
        <Typography sx={{ fontWeight: 800, fontSize: 12, color: '#355e9d', bgcolor: '#edf3fc', px: 1, py: 0.5, borderRadius: 1 }}>{request.base_snapshot?.code}</Typography>
        <Typography sx={{ fontSize: 11.5, fontWeight: 650, color: '#8d692e' }}>Guardada · Pendiente de aprobación</Typography>
      </Stack>
      <Typography sx={{ fontSize: 14, fontWeight: 550, lineHeight: 1.7, color: '#33465e', mb: 2, overflowWrap: 'anywhere' }}>{request.proposed_snapshot?.activity || request.base_snapshot?.activity}</Typography>
      {String(editingItemId) === String(request.action_item_id) && editor ? editor : null}
      {!request.changes?.length && <Alert severity="info">La propuesta volvió a los valores oficiales. Puede seguir editándola.</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="flex-end" spacing={1.25} sx={{ mt: 2, pt: 1.75, borderTop: '1px solid #edf1f6', '& .MuiButton-root': { borderRadius: 1.5, textTransform: 'none', fontWeight: 700, fontSize: 12.5, px: 2, minHeight: 38, boxShadow: 'none' } }}>
        {String(editingItemId) !== String(request.action_item_id) && <Button variant="outlined" startIcon={<EditOutlined />} sx={{ borderColor: '#ccd9eb', color: '#3b5e93' }} onClick={() => onEdit(request)} disabled={Boolean(approving) || Boolean(editingItemId)}>Modificar propuesta</Button>}
        {user.role === 'planeacion_efectividad' && <Button variant="contained" color="success" startIcon={<CheckCircleOutline />} disabled={Boolean(approving) || Boolean(editingItemId)} onClick={() => approve(request)}>{approving === request.id ? 'Aprobando…' : request.changes?.length ? 'Aprobar versión definitiva' : 'Finalizar sin cambios'}</Button>}
      </Stack>
      {editingItemId && user.role === 'planeacion_efectividad' && <Typography sx={{ fontSize: 12, mt: 1 }}>Al guardar y aprobar desde el formulario, la actividad se publicará para todos.</Typography>}
    </Paper>)}
    </Stack>
    </Box>
  </Paper>;
}
