import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField
} from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import theme from '../theme';

function StatefulDialog({ onHeaderClose = () => {}, fullScreen = false }) {
  const [note, setNote] = useState('');

  return (
    <ThemeProvider theme={theme}>
      <Dialog open fullScreen={fullScreen} onClose={() => {}}>
        <DialogTitle>
          Valoración de Seguimiento
          <IconButton aria-label="cerrar" onClick={onHeaderClose}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Nota"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button>Guardar</Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
}

describe('DraggableDialogPaper (soporte global de arrastre en ventanas emergentes)', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  afterEach(() => {
    window.innerWidth = originalInnerWidth;
    window.innerHeight = originalInnerHeight;
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  });

  test('permite arrastrar desde DialogTitle y conserva la posición al re-renderizar', () => {
    render(<StatefulDialog />);

    const dialogPaper = screen.getByRole('dialog');
    const title = screen.getByText('Valoración de Seguimiento');

    expect(dialogPaper.style.transform).toBe('');

    fireEvent.mouseDown(title, { button: 0, clientX: 100, clientY: 100 });
    expect(dialogPaper.dataset.dialogDragging).toBe('true');

    fireEvent.mouseMove(window, { clientX: 220, clientY: 160 });
    expect(dialogPaper.style.transform).toBe('translate3d(120px, 60px, 0)');

    fireEvent.mouseUp(window);
    expect(dialogPaper.dataset.dialogDragging).toBeUndefined();
    expect(dialogPaper.style.transform).toBe('translate3d(120px, 60px, 0)');

    fireEvent.change(screen.getByLabelText('Nota'), { target: { value: 'Avance verificado' } });
    expect(screen.getByLabelText('Nota')).toHaveValue('Avance verificado');
    expect(dialogPaper.style.transform).toBe('translate3d(120px, 60px, 0)');
  });

  test('no intercepta clics en botones interactivos dentro del encabezado', async () => {
    const handleHeaderClose = jest.fn();
    render(<StatefulDialog onHeaderClose={handleHeaderClose} />);

    const dialogPaper = screen.getByRole('dialog');
    const closeButton = screen.getByRole('button', { name: 'cerrar' });

    fireEvent.mouseDown(closeButton, { button: 0, clientX: 400, clientY: 50 });
    fireEvent.mouseMove(window, { clientX: 520, clientY: 140 });
    fireEvent.mouseUp(window);
    fireEvent.click(closeButton);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(handleHeaderClose).toHaveBeenCalledTimes(1);
    expect(dialogPaper.style.transform).toBe('');
  });

  test('arrastrar un diálogo hijo anidado no mueve el diálogo padre', () => {
    render(
      <ThemeProvider theme={theme}>
        <Dialog open onClose={() => {}} PaperProps={{ 'data-testid': 'parent-dialog-paper' }}>
          <DialogTitle>Diálogo Padre</DialogTitle>
          <DialogContent>
            <Dialog open onClose={() => {}} PaperProps={{ 'data-testid': 'child-dialog-paper' }}>
              <DialogTitle>Diálogo Hijo</DialogTitle>
              <DialogContent>Contenido hijo</DialogContent>
            </Dialog>
          </DialogContent>
        </Dialog>
      </ThemeProvider>
    );

    const parentDialog = screen.getByTestId('parent-dialog-paper');
    const childDialog = screen.getByTestId('child-dialog-paper');
    const childTitle = screen.getByText('Diálogo Hijo');

    fireEvent.mouseDown(childTitle, { button: 0, clientX: 120, clientY: 90 });
    fireEvent.mouseMove(window, { clientX: 200, clientY: 150 });
    fireEvent.mouseUp(window);

    expect(parentDialog.style.transform).toBe('');
    expect(childDialog.style.transform).toBe('translate3d(80px, 60px, 0)');
  });

  test('ignora arrastres iniciados dentro de DialogContent para permitir selección normal', () => {
    render(<StatefulDialog />);

    const dialogPaper = screen.getByRole('dialog');
    const input = screen.getByLabelText('Nota');

    fireEvent.mouseDown(input, { button: 0, clientX: 180, clientY: 260 });
    fireEvent.mouseMove(window, { clientX: 300, clientY: 360 });
    fireEvent.mouseUp(window);

    expect(dialogPaper.style.transform).toBe('');
  });

  test('mantiene fijos los diálogos en modo fullScreen', () => {
    render(<StatefulDialog fullScreen />);

    const dialogPaper = screen.getByRole('dialog');
    const title = screen.getByText('Valoración de Seguimiento');

    fireEvent.mouseDown(title, { button: 0, clientX: 100, clientY: 40 });
    fireEvent.mouseMove(window, { clientX: 250, clientY: 140 });
    fireEvent.mouseUp(window);

    expect(dialogPaper.style.transform).toBe('');
  });

  test('restaura el diálogo al centro al hacer doble clic en DialogTitle', () => {
    render(<StatefulDialog />);

    const dialogPaper = screen.getByRole('dialog');
    const title = screen.getByText('Valoración de Seguimiento');

    fireEvent.mouseDown(title, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 190, clientY: 145 });
    fireEvent.mouseUp(window);
    expect(dialogPaper.style.transform).toBe('translate3d(90px, 45px, 0)');

    fireEvent.doubleClick(title, { clientX: 190, clientY: 145 });
    expect(dialogPaper.style.transform).toBe('');
  });

  test('limita el desplazamiento dentro del viewport visible', () => {
    window.innerWidth = 1000;
    window.innerHeight = 700;

    render(<StatefulDialog />);

    const dialogPaper = screen.getByRole('dialog');
    const title = screen.getByText('Valoración de Seguimiento');

    jest.spyOn(dialogPaper, 'getBoundingClientRect').mockReturnValue({
      left: 200,
      top: 100,
      width: 600,
      height: 400,
      right: 800,
      bottom: 500,
      x: 200,
      y: 100,
      toJSON: () => ({})
    });

    fireEvent.mouseDown(title, { button: 0, clientX: 250, clientY: 120 });
    fireEvent.mouseMove(window, { clientX: 3000, clientY: -2000 });
    fireEvent.mouseUp(window);

    // Horizontally leaves at least 120px visible (maxX = 1000 - 120 - 200 = 680).
    // Vertically keeps top edge >= 8px (minY = 8 - 100 = -92).
    expect(dialogPaper.style.transform).toBe('translate3d(680px, -92px, 0)');
  });

  test('permite arrastrar diálogos con encabezado personalizado sin DialogTitle desde la banda superior', () => {
    window.innerWidth = 1280;
    window.innerHeight = 800;

    render(
      <ThemeProvider theme={theme}>
        <Dialog open onClose={() => {}}>
          <div data-testid="custom-header">Encabezado personalizado</div>
          <div data-testid="custom-body">Contenido general</div>
        </Dialog>
      </ThemeProvider>
    );

    const dialogPaper = screen.getByRole('dialog');
    const customHeader = screen.getByTestId('custom-header');
    const customBody = screen.getByTestId('custom-body');

    jest.spyOn(dialogPaper, 'getBoundingClientRect').mockReturnValue({
      left: 200,
      top: 100,
      width: 500,
      height: 320,
      right: 700,
      bottom: 420,
      x: 200,
      y: 100,
      toJSON: () => ({})
    });

    // Cuerpo (> 64px desde top): no debe mover.
    fireEvent.mouseDown(customBody, { button: 0, clientX: 250, clientY: 220 });
    fireEvent.mouseMove(window, { clientX: 340, clientY: 310 });
    fireEvent.mouseUp(window);
    expect(dialogPaper.style.transform).toBe('');

    // Banda superior (<= 64px desde top): sí debe mover.
    fireEvent.mouseDown(customHeader, { button: 0, clientX: 250, clientY: 125 });
    fireEvent.mouseMove(window, { clientX: 340, clientY: 175 });
    fireEvent.mouseUp(window);
    expect(dialogPaper.style.transform).toBe('translate3d(90px, 50px, 0)');
  });

  test('no emite errores ni advertencias de deprecación en consola con el tema global', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(<StatefulDialog />);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });
});
