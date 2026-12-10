import React from 'react';
import { Autocomplete } from '@mui/material';

export default function ActivityBankAutocomplete({ onInputChange, ...props }) {
  return <Autocomplete {...props} onInputChange={(event, value, reason) => {
    // MUI resets its input when the selected value/options change. Only an
    // actual edit or explicit clearing may replace the user's draft text.
    if (reason === 'input' || reason === 'clear') onInputChange?.(event, value, reason);
  }} />;
}
