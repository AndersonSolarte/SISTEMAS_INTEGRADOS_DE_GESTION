import React from 'react';
import { Chip, Tooltip } from '@mui/material';

export default function AnnualOriginBadge({ item }) {
  const year = Number(item?.annual_origin_badge?.source_year);
  if (!Number.isInteger(year) || year < 1900 || year > 2200) return null;
  return <Tooltip title={`Actividad copiada desde la vigencia ${year}. La marca se retira al guardar una modificación en este plan.`}>
    <Chip size="small" label={`Proviene de ${year}`} variant="outlined"
      sx={{ height: 18, fontSize: 9, fontWeight: 750, color: '#1d4ed8', bgcolor: '#eff6ff', borderColor: '#bfdbfe',
        borderRadius: 1, '& .MuiChip-label': { px: 0.75 } }} />
  </Tooltip>;
}
