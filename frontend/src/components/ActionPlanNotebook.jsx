import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { BackspaceOutlined, Close, CloudDoneOutlined, ContentCopy, DeleteOutline, FormatListBulleted, FormatListNumbered, SaveOutlined, StickyNote2Outlined } from '@mui/icons-material';
import service from '../services/strategicPlanningService';
import { formatNotebookList, continueNotebookList } from '../utils/notebookLists';

const sections = [
  { key: 'text', title: 'Notas', label: 'Anotaciones del seguimiento' }
];
const serialize = value => JSON.stringify({ text: [value?.text, value?.commitments, value?.conclusions].filter(part => typeof part === 'string' && part.trim()).join('\n\n') });
const count = value => Object.values(value).reduce((total, field) => total + field.length, 0);

export default function ActionPlanNotebook({ planId, planCode, planTitle }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState(() => serialize());
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [confirmReload, setConfirmReload] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [paused, setPaused] = useState(false);
  const activeKey = 'text';
  const current = useRef({ text: serialize(), baseline: serialize(), revision: 0 });
  const inputs = useRef({});
  const inFlight = useRef(null);
  const loadSequence = useRef(0);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setLoaded(false); setError(null);
    try {
      const data = await service.getPlanNotebook(planId);
      if (sequence !== loadSequence.current) return;
      if (String(data.action_plan_id) !== String(planId)) throw new Error('No fue posible verificar el plan de estas notas.');
      const value = serialize(data);
      current.current = { text: value, baseline: value, revision: data.revision };
      setText(value); setUpdatedAt(data.updated_at); setLoaded(true); setPaused(false);
    } catch (failure) { if (sequence === loadSequence.current) setError({ message: failure.response?.data?.message || 'No fue posible cargar las notas de este plan.' }); }
  }, [planId]);

  useEffect(() => {
    const sequence = loadSequence;
    if (open) load();
    return () => { sequence.current++; };
  }, [open, load]);

  const persist = useCallback(async () => {
    if (inFlight.current) return inFlight.current;
    const { text: draft, baseline, revision } = current.current;
    if (draft === baseline) return true;
    setSaving(true); setError(null);
    const request = (async () => {
      try {
        const saved = await service.savePlanNotebook(planId, { ...JSON.parse(draft), revision });
        if (String(saved.action_plan_id) !== String(planId)) throw new Error('Respuesta de otro plan.');
        current.current.baseline = draft; current.current.revision = saved.revision;
        setUpdatedAt(saved.updated_at);
        return true;
      } catch (failure) {
        setError({ message: failure.response?.data?.message || 'No fue posible guardar. Sus anotaciones permanecen en el editor.', status: failure.response?.status });
        return false;
      } finally { setSaving(false); inFlight.current = null; }
    })();
    inFlight.current = request;
    return request;
  }, [planId]);

  useEffect(() => {
    if (!open || !loaded || saving || error || paused || text === current.current.baseline) return undefined;
    const timer = window.setTimeout(persist, 900);
    return () => window.clearTimeout(timer);
  }, [open, loaded, text, saving, error, paused, persist]);

  useEffect(() => {
    if (!open) return undefined;
    const warn = event => {
      if (current.current.text !== current.current.baseline) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [open]);

  const finishClose = async () => {
    if (closing) return;
    if (!loaded) { setOpen(false); return; }
    setClosing(true);
    let success = await persist();
    if (success && current.current.text !== current.current.baseline) success = await persist();
    if (success) { setOpen(false); setConfirmClose(false); }
    setClosing(false);
  };
  const dirty = loaded && text !== current.current.baseline;
  const draft = JSON.parse(text);
  const active = sections.find(section => section.key === activeKey);
  const close = () => paused && dirty ? setConfirmClose(true) : finishClose();
  const replace = value => { current.current.text = value; setText(value); };
  const edit = (key, value) => {
    const data = { ...JSON.parse(current.current.text), [key]: value };
    if (count(data) > 50000) { setError({ message: 'El bloc admite hasta 50.000 caracteres.' }); return; }
    replace(serialize(data));
  };
  const format = (key, numbered) => {
    const input = inputs.current[key];
    const result = formatNotebookList(JSON.parse(current.current.text)[key], input?.selectionStart || 0, input?.selectionEnd || 0, numbered);
    edit(key, result.text);
    window.requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(result.start, result.end); });
  };
  const typeNote = event => {
    const input = event.target;
    const value = input.value;
    const initialBullet = !JSON.parse(current.current.text).text.trim() && value.trim() && !/^\s*(?:[•*-]|\d+[.)])\s/.test(value);
    const position = input.selectionStart;
    edit(activeKey, initialBullet ? `• ${value}` : value);
    if (initialBullet) window.requestAnimationFrame(() => input.setSelectionRange(position + 2, position + 2));
  };
  const continueList = event => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent?.isComposing) return;
    const input = inputs.current[activeKey];
    const result = continueNotebookList(JSON.parse(current.current.text)[activeKey], input.selectionStart, input.selectionEnd);
    if (!result) return;
    event.preventDefault();
    edit(activeKey, result.text);
    window.requestAnimationFrame(() => { input.focus(); input.setSelectionRange(result.start, result.end); });
  };
  const deleteNotes = async () => {
    setConfirmDelete(false); setClosing(true);
    if (inFlight.current) await inFlight.current;
    const previous = current.current.text;
    replace(serialize());
    if (await persist()) setPaused(false); else { replace(previous); setPaused(true); }
    setClosing(false);
  };
  return <>
    <Button onClick={() => setOpen(true)} aria-label="Abrir notas de este plan" sx={{ minWidth: 54, alignSelf: 'center', flexDirection: 'column', gap: 0.15, textTransform: 'none', color: '#ffffff', fontSize: 10.5, fontWeight: 800, borderRadius: 2, px: 1, py: 0.6, bgcolor: 'rgba(255,255,255,.1)', '&:hover': { bgcolor: 'rgba(255,255,255,.22)' } }}>
      <StickyNote2Outlined sx={{ fontSize: 25, color: '#ffffff' }} />Notas
    </Button>
    <Dialog open={open} onClose={close} fullWidth maxWidth="md" aria-labelledby="plan-notebook-title" PaperProps={{ sx: { borderRadius: 3, maxHeight: 'calc(100dvh - 32px)', m: 2, width: 'calc(100% - 32px)' } }}>
      <DialogTitle sx={{ pr: 7, pb: 1.5, borderBottom: '1px solid #e2e8f0', bgcolor: '#eef3f9' }}>
        <Stack direction="row" spacing={1.25} alignItems="center"><StickyNote2Outlined sx={{ color: '#b77914' }} /><Typography id="plan-notebook-title" component="h2" sx={{ fontSize: 19, fontWeight: 850, color: '#20395d' }}>Bloc de notas del plan</Typography></Stack>
        <Typography sx={{ mt: 0.75, fontSize: 12, color: '#64748b', overflowWrap: 'anywhere' }}>{planCode} · {planTitle}</Typography>
        <IconButton aria-label="Cerrar notas" onClick={close} disabled={closing} sx={{ position: 'absolute', right: 12, top: 12 }}><Close /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: '18px !important', bgcolor: '#f5f7fb' }}>
        {error && <Alert severity="warning" sx={{ mb: 1.5 }}>{error.message}</Alert>}
        {paused && dirty && <Alert severity="info" sx={{ mb: 1.5 }}>El editor se limpió. Las notas guardadas se conservan hasta que pulse «Guardar notas».</Alert>}
        {!loaded ? <Box sx={{ py: 5, textAlign: 'center' }}>{!error && <CircularProgress size={28} />}</Box> : <Paper variant="outlined" sx={{ borderRadius: 2.5, borderColor: '#dce5ef', overflow: 'hidden' }}>
          <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
            <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={1} sx={{ mb: 1, gap: 1 }}>
              <Stack direction="row" spacing={0.25} sx={{ bgcolor: '#f1f5f9', borderRadius: 1.5 }}>
                <Tooltip title="Aplicar viñetas a las líneas seleccionadas"><span><IconButton aria-label={`Viñetas en ${active.title}`} disabled={closing} onClick={() => format(activeKey, false)} size="small"><FormatListBulleted fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Numerar las líneas seleccionadas"><span><IconButton aria-label={`Numerar ${active.title}`} disabled={closing} onClick={() => format(activeKey, true)} size="small"><FormatListNumbered fontSize="small" /></IconButton></span></Tooltip>
              </Stack>
            </Stack>
            <TextField key={activeKey} fullWidth multiline minRows={9} maxRows={18} label={active.label} placeholder={`Escriba aquí sus ${active.title.toLowerCase()}…`} value={draft[activeKey]} disabled={closing}
              inputRef={input => { inputs.current[activeKey] = input; }} onChange={typeNote} onKeyDown={continueList}
              inputProps={{ maxLength: 50000 - count(draft) + draft[activeKey].length, spellCheck: true, lang: 'es' }}
              sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#ffffff', alignItems: 'flex-start', fontSize: 14, lineHeight: 1.9, borderRadius: 2 } }} />
          </Box>
        </Paper>}
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mt: 1.25, flexWrap: 'wrap', gap: 1 }}>
          <Chip size="small" icon={saving ? <CircularProgress size={13} /> : <CloudDoneOutlined />} label={saving ? 'Guardando…' : error ? 'Guardado pendiente' : dirty ? 'Cambios pendientes' : loaded ? 'Guardado' : 'Cargando…'} sx={{ bgcolor: error ? '#fff7ed' : '#edf6f4', color: error ? '#92400e' : '#116654', fontSize: 11 }} />
          <Typography sx={{ fontSize: 11, color: '#64748b' }}>{count(draft).toLocaleString('es-CO')} / 50.000 caracteres{updatedAt ? ` · ${new Date(updatedAt).toLocaleString('es-CO')}` : ''}</Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 0.5, flexWrap: 'wrap' }}>
        {error && loaded && <Button startIcon={<ContentCopy />} onClick={async () => { try { await navigator.clipboard.writeText(sections.map(section => `${section.title}\n${draft[section.key]}`).join('\n\n')); } catch (_) { setError({ ...error, message: 'Seleccione el texto del editor y cópielo para conservar sus anotaciones.' }); } }}>Copiar mis notas</Button>}
        {error && <Button onClick={() => dirty ? setConfirmReload(true) : load()}>Recargar notas</Button>}
        <Button startIcon={<DeleteOutline />} color="error" onClick={() => setConfirmDelete(true)} disabled={!loaded || saving || closing || (!count(draft) && !count(JSON.parse(current.current.baseline)))} sx={{ textTransform: 'none', mr: 'auto' }}>Eliminar notas guardadas</Button>
        <Button startIcon={<BackspaceOutlined />} onClick={() => { replace(serialize()); setPaused(true); }} disabled={!loaded || saving || closing || !count(draft)} sx={{ textTransform: 'none' }}>Limpiar</Button>
        {loaded && <Button startIcon={<SaveOutlined />} variant="contained" onClick={async () => { if (await persist()) setPaused(false); }} disabled={saving || closing || !dirty || error?.status === 409} sx={{ textTransform: 'none', borderRadius: 2 }}>Guardar notas</Button>}
        <Button variant="contained" onClick={close} disabled={closing} sx={{ textTransform: 'none', borderRadius: 2 }}>{closing ? 'Guardando…' : 'Listo'}</Button>
      </DialogActions>
    </Dialog>
    <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} maxWidth="xs" fullWidth>
      <DialogTitle>Eliminar notas de este plan</DialogTitle>
      <DialogContent>Se eliminará el contenido guardado en el bloc de este plan. Las actas ya generadas se conservan.</DialogContent>
      <DialogActions><Button onClick={() => setConfirmDelete(false)}>Cancelar</Button><Button color="error" onClick={deleteNotes}>Eliminar notas</Button></DialogActions>
    </Dialog>
    <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} maxWidth="xs" fullWidth>
      <DialogTitle>Cambios sin guardar</DialogTitle>
      <DialogContent>Puede guardar el contenido actual o cerrar conservando la última versión guardada.</DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap' }}><Button onClick={() => setConfirmClose(false)}>Cancelar</Button><Button onClick={() => { setConfirmClose(false); setOpen(false); }}>Descartar cambios</Button><Button onClick={finishClose}>Guardar y cerrar</Button></DialogActions>
    </Dialog>
    <Dialog open={confirmReload} onClose={() => setConfirmReload(false)} maxWidth="xs" fullWidth>
      <DialogTitle>Recargar notas guardadas</DialogTitle>
      <DialogContent>Se reemplazará el texto del editor por la versión guardada. Copie primero las anotaciones que desea conservar.</DialogContent>
      <DialogActions><Button onClick={() => setConfirmReload(false)}>Cancelar</Button><Button onClick={() => { setConfirmReload(false); load(); }}>Recargar</Button></DialogActions>
    </Dialog>
  </>;
}
