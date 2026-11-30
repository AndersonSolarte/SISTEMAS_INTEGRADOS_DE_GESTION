import React, { useEffect, useState } from 'react';
import { Alert, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import strategicPlanningService from '../services/strategicPlanningService';

export default function ActionItemChangeReviewPanel({ planId, user, refreshKey, onRequestsChange, onEdit, onApproved, editingItemId, editor }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [approving, setApproving] = useState(null);
  const { enqueueSnackbar } = useSnackbar();
  const allowed = ['administrador', 'planeacion_efectividad'].includes(user?.role);
  const focusRequest = new URLSearchParams(window.location.search).get('activityChange');
  const focusRevision = new URLSearchParams(window.location.search).get('changeRevision');
  useEffect(() => {
    if (!allowed || !planId) return;
    let current = true;
    setLoading(true);
    strategicPlanningService.listItemChanges(planId).then(response => {
      if (current) { setRequests(response.data || []); onRequestsChange?.(response.data || []); setError(''); }
    }).catch(err => { if (current) setError(err.response?.data?.message || 'No se pudieron cargar las revisiones.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [planId, allowed, refreshKey, onRequestsChange, focusRequest, focusRevision]);
  useEffect(() => {
    if (!focusRequest || !requests.length) return;
    const timer = setTimeout(() => document.getElementById('activity-change-' + focusRequest)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 100);
    return () => clearTimeout(timer);
  }, [focusRequest, requests]);
  if (!allowed) return null;
  const pending = requests.filter(request => request.status === 'pending');
  const approve = async request => {
    setApproving(request.id);
    try {
      const response = await strategicPlanningService.approveItemChange(planId, request.action_item_id, request.id, request.revision);
      enqueueSnackbar('Versión definitiva aprobada. La actividad ya está actualizada para todos.', { variant: 'success' });
      if (!response.data?.email_delivery?.success) enqueueSnackbar('La aprobación quedó guardada; no se confirmó el correo de evidencia.', { variant: 'warning' });
      await onApproved?.();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'No fue posible aprobar la revisión.', { variant: 'error' });
      await onApproved?.();
    } finally { setApproving(null); }
  };
  return <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, md: 2.5 }, my: 2, borderColor: '#c3d6ec' }}>
    <Stack direction="row" alignItems="center" spacing={1} mb={1}>
      <Typography fontWeight={850}>Revisión de cambios de actividades</Typography>
      <Chip size="small" label={`${pending.length} pendientes`} color={pending.length ? 'warning' : 'default'} />
      {loading && <CircularProgress size={18} />}
    </Stack>
    <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 1.5 }}>La versión oficial se conserva hasta la aprobación definitiva de Planeación y Efectividad.</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    {!loading && !pending.length && <Typography sx={{ fontSize: 13 }}>No hay propuestas pendientes.</Typography>}
    {pending.map(request => <Paper key={request.id} id={'activity-change-' + request.id} variant="outlined" sx={{ p: 2, my: 1.5, borderRadius: 2, scrollMarginTop: 140 }}>
      <Typography fontWeight={800} mb={1.5}>{request.base_snapshot?.code} · Pendiente de aprobación</Typography>
      {String(editingItemId) === String(request.action_item_id) && editor ? editor : null}
      {!request.changes?.length && <Alert severity="info">La propuesta volvió a los valores oficiales. Puede seguir editándola.</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} mt={2}>
        {String(editingItemId) !== String(request.action_item_id) && <Button variant="outlined" onClick={() => onEdit(request)} disabled={Boolean(approving) || Boolean(editingItemId)}>Modificar propuesta</Button>}
        {user.role === 'planeacion_efectividad' && <Button variant="contained" color="success" disabled={Boolean(approving) || Boolean(editingItemId)} onClick={() => approve(request)}>{approving === request.id ? 'Aprobando…' : request.changes?.length ? 'Aprobar versión definitiva' : 'Finalizar sin cambios'}</Button>}
      </Stack>
      {editingItemId && user.role === 'planeacion_efectividad' && <Typography sx={{ fontSize: 12, mt: 1 }}>Guarde la propuesta o cancele la edición del formulario antes de aprobar.</Typography>}
    </Paper>)}

  </Paper>;
}
