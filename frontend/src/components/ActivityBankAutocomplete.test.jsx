import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { TextField } from '@mui/material';
import ActivityBankAutocomplete from './ActivityBankAutocomplete';

function Form({ options = ['Texto anterior'] }) {
  const [text, setText] = useState('Texto anterior');
  const [saved, setSaved] = useState('');
  return <>
    <ActivityBankAutocomplete freeSolo autoSelect={false} clearOnBlur={false} options={options}
      value={text} inputValue={text} onInputChange={(_, next) => setText(next)}
      onChange={(_, next) => setText(next || '')}
      renderInput={params => <TextField {...params} label="Actividad" />} />
    <button onClick={() => setSaved(text)}>Guardar</button><output>{saved}</output>
  </>;
}

test('keeps edited text after new suggestions arrive, blur, saving and saving again', () => {
  const { rerender } = render(<Form />);
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: 'Texto corregido, con observaciones nuevas.' } });
  rerender(<Form options={['Texto anterior', 'Nueva sugerencia del servidor']} />);
  fireEvent.blur(input);
  fireEvent.click(screen.getByText('Guardar'));
  expect(input).toHaveValue('Texto corregido, con observaciones nuevas.');
  expect(screen.getByRole('status')).toHaveTextContent('Texto corregido, con observaciones nuevas.');
  fireEvent.click(screen.getByText('Guardar'));
  expect(input).toHaveValue('Texto corregido, con observaciones nuevas.');
});

test('can replace the original activity completely and explicitly clear the field', () => {
  render(<Form />);
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: 'Otra actividad' } });
  fireEvent.blur(input);
  expect(input).toHaveValue('Otra actividad');
  fireEvent.change(input, { target: { value: '' } });
  fireEvent.blur(input);
  expect(input).toHaveValue('');
});
