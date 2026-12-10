import React, { useLayoutEffect, useRef, useState } from 'react';
import { Badge, Fab, Tooltip } from '@mui/material';
import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutline';

// Older hot-reloaded pages can still import this name. It must never add space.
export const actionPlanChatSafeAreaSx = Object.freeze({});

export default function ActionPlanChatButton({ count = 0, onClick, hidden = false }) {
  const buttonRef = useRef(null);
  const [overTable, setOverTable] = useState(false);
  useLayoutEffect(() => {
    const button = buttonRef.current;
    if (!button || hidden) return undefined;
    const scope = button.closest('.MuiDialog-paper') || button.parentElement;
    let frame = null;
    const measure = () => {
      const box = button.getBoundingClientRect();
      const blocked = box.width > 0 && box.height > 0 && [...scope.querySelectorAll('.MuiTableContainer-root')].some(table => {
        const target = table.getBoundingClientRect();
        return target.width > 0 && target.height > 0 && box.left < target.right + 8 && box.right > target.left - 8
          && box.top < target.bottom + 8 && box.bottom > target.top - 8;
      });
      setOverTable(previous => previous === blocked ? previous : blocked);
    };
    const schedule = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => { frame = null; measure(); });
    };
    measure();
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resize?.observe(scope);
    const mutation = new MutationObserver(schedule);
    mutation.observe(scope, { childList: true, subtree: true });
    return () => {
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      resize?.disconnect(); mutation.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [hidden]);
  if (hidden) return null;
  return <Tooltip title={overTable ? '' : 'Chat del plan'} placement="left" arrow>
    <Fab ref={buttonRef} aria-label="Abrir chat del plan" aria-hidden={overTable || undefined} disabled={overTable} onClick={onClick}
      sx={{ position: 'fixed', bottom: 'max(20px, env(safe-area-inset-bottom))',
        // Visibility preserves the measurement area and prevents hide/show loops.
        visibility: overTable ? 'hidden' : 'visible', pointerEvents: overTable ? 'none' : 'auto',
        right: 12, width: 52, height: 52,
        '@media (min-width: 600px)': { right: 24, width: 56, height: 56 },
        '@media (min-width: 900px)': { right: 32 },
        bgcolor: '#008069', color: '#fff', zIndex: theme => theme.zIndex.fab,
        boxShadow: '0 5px 18px rgba(0,128,105,.28)',
        '&:hover': { bgcolor: '#006a57' } }}>
      <Badge badgeContent={count} invisible={!count} color="error" max={99}>
        <ChatBubbleOutline sx={{ fontSize: 26 }} />
      </Badge>
    </Fab>
  </Tooltip>;
}
