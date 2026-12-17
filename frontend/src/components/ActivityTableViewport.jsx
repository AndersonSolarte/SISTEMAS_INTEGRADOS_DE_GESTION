import React, { useLayoutEffect, useRef, useState } from 'react';
import { Box, Portal, TableContainer } from '@mui/material';

const BAR_HEIGHT = 18;

export default function ActivityTableViewport({ children, sx, ...props }) {
  const tableRef = useRef(null);
  const barRef = useRef(null);
  const [position, setPosition] = useState({ visible: false, left: 0, top: 0, width: 0, contentWidth: 0 });

  useLayoutEffect(() => {
    const table = tableRef.current;
    if (!table) return undefined;
    let frame = null;
    const measure = () => {
      const rect = table.getBoundingClientRect();
      const viewport = window.visualViewport;
      let left = Math.max(rect.left, viewport?.offsetLeft || 0);
      let right = Math.min(rect.right, (viewport?.offsetLeft || 0) + (viewport?.width || window.innerWidth));
      let bottom = (viewport?.offsetTop || 0) + (viewport?.height || window.innerHeight);
      let top = viewport?.offsetTop || 0;
      // The dialog's vertical scroller can have a footer above the window edge.
      // Keep the horizontal bar within its actual visible area.
      for (let parent = table.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (/(auto|scroll|hidden|clip)/.test(`${style.overflowX} ${style.overflowY}`)) {
          const box = parent.getBoundingClientRect();
          left = Math.max(left, box.left); right = Math.min(right, box.right);
          if (/(auto|scroll)/.test(style.overflowY)) {
            bottom = Math.min(bottom, box.bottom); top = Math.max(top, box.top);
          }
        }
      }
      const width = Math.max(0, right - left);
      const overflow = table.scrollWidth - table.clientWidth;
      const next = { left, top: bottom - BAR_HEIGHT, width, contentWidth: width + overflow,
        visible: width > 0 && overflow > 1 && rect.top < bottom - BAR_HEIGHT && rect.bottom > bottom + 1 && bottom > top + BAR_HEIGHT };
      setPosition(previous => Object.keys(next).every(key => previous[key] === next[key]) ? previous : next);
      if (barRef.current && Math.abs(barRef.current.scrollLeft - table.scrollLeft) > 1) barRef.current.scrollLeft = table.scrollLeft;
    };
    const schedule = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => { frame = null; measure(); });
    };
    measure();
    table.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    resize?.observe(table);
    if (table.firstElementChild) resize?.observe(table.firstElementChild);
    const mutation = new MutationObserver(schedule);
    mutation.observe(table, { childList: true, subtree: true, characterData: true });
    return () => {
      table.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('scroll', schedule);
      resize?.disconnect(); mutation.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    if (barRef.current && tableRef.current) barRef.current.scrollLeft = tableRef.current.scrollLeft;
  }, [position]);

  return <>
    <TableContainer {...props} ref={tableRef} sx={sx}>{children}</TableContainer>
    <Portal container={() => tableRef.current?.closest('[role="dialog"]') || document.body}>
      <Box ref={barRef} role="region" aria-label="Desplazamiento horizontal de actividades" tabIndex={0}
        onScroll={event => {
          const table = tableRef.current;
          if (table && Math.abs(table.scrollLeft - event.currentTarget.scrollLeft) > 1) table.scrollLeft = event.currentTarget.scrollLeft;
        }}
        sx={{ display: position.visible ? 'block' : 'none', position: 'fixed', left: position.left, top: position.top,
          width: position.width, height: BAR_HEIGHT, overflowX: 'scroll', overflowY: 'hidden',
          zIndex: 1101, bgcolor: '#e2e8f0', borderTop: '1px solid #cbd5e1', boxSizing: 'border-box',
          scrollbarColor: '#64748b #e2e8f0', '&::-webkit-scrollbar': { height: 16 },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#64748b', borderRadius: 8, border: '3px solid #e2e8f0' },
          '&::-webkit-scrollbar-track': { bgcolor: '#e2e8f0' }, '&:focus-visible': { outline: '2px solid #2563eb', outlineOffset: -2 } }}>
        <Box sx={{ width: position.contentWidth, height: 1 }} />
      </Box>
    </Portal>
  </>;
}
