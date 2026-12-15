import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ActionPlanCompletionCelebration, {
  usePlanCompletionCelebration
} from './ActionPlanCompletionCelebration';

function CelebrationHarness({
  enabled = true,
  scopeKey = 'plan:1',
  progressNumeric = 0,
  totalActivities = 5,
  planTitle = 'Plan de Acción 2026',
  dependencyName = 'Departamento de Idiomas',
  year = '2026',
  completedActivities = 5,
  autoCloseMs = 9500
}) {
  const { open, close } = usePlanCompletionCelebration({
    enabled,
    scopeKey,
    progressNumeric,
    totalActivities
  });

  return (
    <ActionPlanCompletionCelebration
      open={open}
      onClose={close}
      planTitle={planTitle}
      dependencyName={dependencyName}
      year={year}
      completedActivities={completedActivities}
      totalActivities={totalActivities}
      autoCloseMs={autoCloseMs}
    />
  );
}

describe('ActionPlanCompletionCelebration', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('dispara en transición en vivo a 100%, muestra texto ejecutivo y evita duplicar el nombre', () => {
    const { rerender } = render(
      <CelebrationHarness
        scopeKey="editor:10"
        progressNumeric={85}
        totalActivities={4}
        completedActivities={3}
      />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness
        scopeKey="editor:10"
        progressNumeric={100}
        totalActivities={4}
        completedActivities={4}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('UNIVERSIDAD CESMAG · DESPLIEGUE ESTRATÉGICO')).toBeInTheDocument();
    expect(screen.getByText('¡Enhorabuena!')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Cumplimiento total · 4/4 actividades')).toBeInTheDocument();
    expect(screen.getByText('Departamento de Idiomas')).toBeInTheDocument();
    expect(screen.getByText('Plan de Acción 2026')).toBeInTheDocument();
    expect(screen.getByText('Cordial saludo de paz y bien.')).toBeInTheDocument();
    expect(screen.getByText('Estimado(a) líder del Plan de Acción:')).toBeInTheDocument();
    expect(screen.getByText(/reconoce el cumplimiento del 100 % de las metas registradas en la vigencia 2026/)).toBeInTheDocument();
    expect(screen.getByText('Dirección de Planeación y Aseguramiento de la Calidad')).toBeInTheDocument();
    expect(screen.getByAltText('Escudo Universidad CESMAG')).toBeInTheDocument();

    // Si planTitle ya contiene dependencyName, evita mostrar subtítulo redundante.
    rerender(
      <CelebrationHarness
        scopeKey="editor:11"
        progressNumeric={100}
        totalActivities={5}
        completedActivities={5}
        dependencyName="Oficina de Bienes y Servicios"
        planTitle="Plan de Acción Oficina de Bienes y Servicios 2026"
        year="2026"
      />
    );

    expect(screen.getByText('Oficina de Bienes y Servicios')).toBeInTheDocument();
    expect(screen.queryByText('Plan de Acción Oficina de Bienes y Servicios 2026')).not.toBeInTheDocument();
  });

  test('vuelve a celebrar cada vez que se reabre o se reingresa a un plan al 100%', () => {
    const { unmount } = render(
      <CelebrationHarness
        scopeKey="leader:22"
        progressNumeric={100}
        totalActivities={6}
        completedActivities={6}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    unmount();

    // Nuevo montaje (reingreso del líder al plan): vuelve a abrir la celebración.
    const { rerender } = render(
      <CelebrationHarness
        scopeKey="leader:22"
        progressNumeric={100}
        totalActivities={6}
        completedActivities={6}
      />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Transición enabled: true -> false -> true (reingreso a pestaña Seguimiento / reapertura).
    rerender(
      <CelebrationHarness
        enabled={false}
        scopeKey="leader:22"
        progressNumeric={100}
        totalActivities={6}
        completedActivities={6}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness
        enabled
        scopeKey="leader:22"
        progressNumeric={100}
        totalActivities={6}
        completedActivities={6}
      />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('no vuelve a abrir tras cerrar si ocurre refresco en segundo plano permaneciendo abierto', () => {
    const { rerender } = render(
      <CelebrationHarness
        scopeKey="editor:55"
        progressNumeric={100}
        totalActivities={5}
        completedActivities={5}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Polling actualiza props manteniendo mismo enabled y scopeKey al 100%.
    rerender(
      <CelebrationHarness
        scopeKey="editor:55"
        progressNumeric={100}
        totalActivities={5}
        completedActivities={5}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('no dispara cuando enabled es false, totalActivities es 0 o progressNumeric es menor a 100', () => {
    const { rerender } = render(
      <CelebrationHarness enabled={false} scopeKey="editor:33" progressNumeric={100} totalActivities={5} />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness enabled scopeKey="editor:33" progressNumeric={100} totalActivities={0} />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness enabled scopeKey="editor:33" progressNumeric={99.99} totalActivities={5} />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('permite cerrar con Cerrar celebración, Escape, clic en backdrop y autocierre por temporizador', () => {
    const { rerender } = render(
      <CelebrationHarness scopeKey="editor:a" progressNumeric={100} autoCloseMs={5000} />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar celebración' }));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness scopeKey="editor:b" progressNumeric={100} autoCloseMs={5000} />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness scopeKey="editor:c" progressNumeric={100} autoCloseMs={5000} />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('dialog'));
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <CelebrationHarness scopeKey="editor:d" progressNumeric={100} autoCloseMs={4000} />
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(4050);
    });
    act(() => {
      jest.advanceTimersByTime(450);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
