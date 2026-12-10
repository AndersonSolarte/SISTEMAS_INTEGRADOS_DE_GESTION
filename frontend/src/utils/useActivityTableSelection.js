import { useState } from 'react';

// All indicator rows of an activity share the same selection, including sticky cells.
export default function useActivityTableSelection(scope) {
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const key = id => `${scope}:${id}`;
  return {
    select: id => setSelected(key(id)),
    rowProps: id => ({
      tabIndex: 0,
      'aria-selected': selected === key(id),
      'data-activity-selected': selected === key(id),
      'data-activity-hovered': hovered === key(id),
      onClick: () => setSelected(key(id)),
      onFocus: () => setSelected(key(id)),
      onMouseEnter: () => setHovered(key(id)),
      onMouseLeave: () => setHovered(null),
      onKeyDown: event => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setSelected(key(id));
        }
      }
    })
  };
}

export const activityTableContainerSx = {
  width: '100%', maxWidth: '100%', height: 'auto', maxHeight: 'none',
  overflowX: 'auto', overflowY: 'hidden', WebkitOverflowScrolling: 'touch'
};

export const compactActivityTableSx = {
  '& thead .MuiTableCell-head': {
    bgcolor: '#2f5597 !important', color: '#fff !important',
    py: '10px !important', px: '10px !important', fontSize: 11.5, lineHeight: 1.3
  },
  '& tbody .MuiTableCell-body': {
    py: '6px !important', px: '10px !important', verticalAlign: 'middle !important',
    fontSize: 12, lineHeight: 1.35
  },
  '& tbody .MuiTypography-root': { lineHeight: 1.35 },
  '& tbody tr[data-activity-hovered="true"] > td': { bgcolor: '#f0f6ff !important' },
  '& tbody tr[data-activity-selected="true"] > td': { bgcolor: '#e3efff !important' },
  '& tbody tr:focus-visible': { outline: '2px solid #2563eb', outlineOffset: -2 }
};
