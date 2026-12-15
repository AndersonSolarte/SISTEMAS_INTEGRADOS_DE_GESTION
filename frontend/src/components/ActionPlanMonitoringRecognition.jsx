import MonitoringCoverageCard from './MonitoringCoverageCard';
import React from 'react';
import { Box, Button, Chip, Dialog, DialogActions, IconButton, Stack, Typography } from '@mui/material';
import { AssignmentTurnedIn, Close } from '@mui/icons-material';
import { usePlanCompletionCelebration } from './ActionPlanCompletionCelebration';
import escudoCesmag from '../assets/logo-cesmag.png';

export { default as MonitoringCoverageCard } from './MonitoringCoverageCard';

export default function ActionPlanMonitoringRecognition({ enabled, plan, coverage, globalProgress = null, goalComplete = false, showCard = true }) {
  const progress = globalProgress !== null && globalProgress !== undefined && Number.isFinite(Number(globalProgress))
    ? Number(globalProgress).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %'
    : 'Pendiente de consolidación';
  const dependency = plan?.organizationalUnit?.name || plan?.dependency_name || 'su dependencia';
  const recognition = usePlanCompletionCelebration({
    enabled: Boolean(enabled && !goalComplete && plan?.id),
    scopeKey: plan?.id ? `monitoring:${plan.id}` : '',
    progressNumeric: coverage.percent,
    totalActivities: coverage.expected
  });
  return <>
    {showCard && <MonitoringCoverageCard coverage={coverage} />}
    <Dialog open={recognition.open} onClose={recognition.close} maxWidth="sm" fullWidth aria-labelledby="monitoring-recognition-title" PaperProps={{ sx: { borderRadius: { xs: 3, sm: 4 }, overflow: 'hidden', m: 2, width: 'calc(100% - 32px)', maxWidth: 540, maxHeight: 'calc(100dvh - 32px)', boxShadow: '0 28px 90px rgba(15,35,65,.32)' } }}>
      <Box sx={{ position: 'relative', flexShrink: 0, px: { xs: 2.5, sm: 3 }, py: 1.75, color: '#ffffff', background: 'radial-gradient(ellipse at 100% 0%, #3567a1 0%, transparent 65%), linear-gradient(120deg, #182e51, #1f5ba3)' }}>
        <IconButton aria-label="Cerrar reconocimiento" onClick={recognition.close} sx={{ position: 'absolute', top: 8, right: 8, color: '#ffffff', bgcolor: 'rgba(255,255,255,.08)' }}><Close fontSize="small" /></IconButton>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ pr: 2 }}>
          <Box sx={{ width: 'clamp(44px, 8vh, 60px)', height: 'clamp(44px, 8vh, 60px)', p: 0.4, borderRadius: '50%', bgcolor: '#ffffff', flexShrink: 0, boxShadow: '0 6px 20px rgba(0,0,0,.18)' }}>
            <Box component="img" src={escudoCesmag} alt="Escudo Universidad CESMAG" sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: { xs: 14, sm: 16 }, letterSpacing: 1, fontWeight: 850 }}>UNIVERSIDAD CESMAG</Typography>
            <Typography sx={{ fontSize: 12, color: '#dbeafe', mt: 0.5 }}>Compromiso con la gestión institucional</Typography>
          </Box>
        </Stack>
      </Box>
      <Box sx={{ height: 4, flexShrink: 0, background: 'linear-gradient(90deg, #ba1828 0% 25%, #ffffff 25% 50%, #008475 50% 100%)' }} />
      <Box sx={{ p: { xs: 2.5, sm: 3 }, minHeight: 0, overflowY: 'auto', background: 'linear-gradient(155deg, #ffffff, #f4f8fc)' }}>
        <Chip size="small" icon={<AssignmentTurnedIn />} label="Seguimiento registrado" sx={{ bgcolor: '#e0f2ed', color: '#086454', fontWeight: 800, mb: 1.25 }} />
        <Typography id="monitoring-recognition-title" variant="h5" sx={{ color: '#20395d', fontWeight: 900, fontSize: 'clamp(21px, 3.6vh, 25px)', lineHeight: 1.3 }}>Gracias por su trabajo y dedicación</Typography>
        <Typography sx={{ mt: 1.25, color: '#20395d', fontSize: 13, fontWeight: 700 }}>Cordial saludo de paz y bien.</Typography>
        <Typography sx={{ mt: 1, color: '#334155', fontSize: 13, lineHeight: 1.6 }}>Estimado(a) líder del Plan de Acción de {dependency}:</Typography>
        <Typography sx={{ mt: 1.5, color: '#475569', fontSize: 13, lineHeight: 1.65 }}>La Dirección de Planeación y Aseguramiento de la Calidad agradece su compromiso y dedicación en el registro del seguimiento del Plan de Acción. La información reportada contribuye a la evaluación de los resultados, al fortalecimiento de la gestión estratégica y táctica y a la mejora continua de la Universidad CESMAG.</Typography>
        <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 2.5, bgcolor: '#edf4fb', border: '1px solid #cfdeef' }}>
          <Typography sx={{ fontSize: 11, letterSpacing: 0.7, textTransform: 'uppercase', fontWeight: 800, color: '#375b86' }}>Cumplimiento global alcanzado</Typography>
          <Typography sx={{ fontSize: 'clamp(27px, 5vh, 34px)', fontWeight: 900, color: '#20395d', lineHeight: 1.25, mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{progress}</Typography>
          <Typography sx={{ fontSize: 12, color: '#526880', mt: 0.5 }}>Resultado acumulado del Plan de Acción en los periodos evaluados.</Typography>
        </Box>
        <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 2, bgcolor: '#eef4fb', borderLeft: '3px solid #1f5ba3' }}>
          <Typography sx={{ fontWeight: 800, color: '#20395d', fontSize: 14 }}>{dependency}</Typography>
          <Typography sx={{ fontSize: 12, color: '#64748b', mt: 0.5 }}>Vigencia {plan?.term?.year || plan?.year} · {coverage.completedActivities} actividades con seguimiento registrado</Typography>
        </Box>
        <Typography sx={{ mt: 1.5, fontSize: 11.5, color: '#64748b', lineHeight: 1.7 }}>Se ha completado el registro de las valoraciones correspondientes a los cortes aplicables. Este reconocimiento destaca el reporte del seguimiento; el porcentaje global expresa el cumplimiento de las metas registradas.</Typography>
        <Box sx={{ mt: 1.75, pt: 1.5, borderTop: '1px solid #e2e8f0' }}>
          <Typography sx={{ fontSize: 12, color: '#64748b', mb: 0.5 }}>Atentamente,</Typography>
          <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#20395d' }}>Dirección de Planeación y Aseguramiento de la Calidad</Typography>
          <Typography sx={{ fontSize: 11.5, color: '#64748b', mt: 0.4 }}>Universidad CESMAG</Typography>
        </Box>
      </Box>
      <DialogActions sx={{ px: { xs: 2.5, sm: 3 }, py: 1.5, bgcolor: '#ffffff', borderTop: '1px solid #edf2f7', flexShrink: 0 }}><Button variant="contained" onClick={recognition.close} sx={{ bgcolor: '#008475', '&:hover': { bgcolor: '#006b60' }, textTransform: 'none', fontWeight: 800, px: 3, borderRadius: 2, boxShadow: 'none' }}>Continuar al plan</Button></DialogActions>
    </Dialog>
  </>;
}
