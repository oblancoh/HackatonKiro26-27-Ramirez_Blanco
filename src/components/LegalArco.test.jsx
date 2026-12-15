import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import App from '../App.jsx';
import DonantesPanel from './DonantesPanel.jsx';
import EntidadPanel from './EntidadPanel.jsx';
import DonacionesPanel from './DonacionesPanel.jsx';
import FooterLegal from './FooterLegal.jsx';
import LiveRegion from './LiveRegion.jsx';
import { AppStateProvider } from '../context/AppStateContext.jsx';

const montar = (ui) =>
  render(
    <AppStateProvider>
      {ui}
      <LiveRegion />
    </AppStateProvider>,
  );

describe('FooterLegal y Modal', () => {
  it('abre el modal, enfoca el encabezado, atrapa el foco y devuelve el foco con Escape', async () => {
    const user = userEvent.setup();
    montar(<FooterLegal />);
    const boton = screen.getByRole('button', { name: 'Política de Privacidad' });
    await user.click(boton);
    const dialogo = screen.getByRole('dialog', { name: 'Política de Privacidad' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(within(dialogo).getByRole('heading', { name: 'Política de Privacidad' })).toHaveFocus();
    expect(within(dialogo).getByText('v1.0-demo')).toBeInTheDocument();
    expect(within(dialogo).getByText(/orientativo/i)).toBeInTheDocument();
    for (let i = 0; i < 4; i++) {
      await user.tab();
      expect(dialogo.contains(document.activeElement)).toBe(true);
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(boton).toHaveFocus();
  });

  it('el botón Cerrar cierra el Aviso Legal y devuelve el foco', async () => {
    const user = userEvent.setup();
    montar(<FooterLegal />);
    const boton = screen.getByRole('button', { name: 'Aviso Legal' });
    await user.click(boton);
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(boton).toHaveFocus();
  });

  it('el pie legal está presente en la aplicación', () => {
    montar(<App />);
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});

describe('Derechos ARCO', () => {
  it('exporta datos con nombre accesible y anuncia el resultado', async () => {
    const user = userEvent.setup();
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    montar(<DonantesPanel />);
    const botones = screen.getAllByRole('button', { name: /^Exportar datos \(JSON\) de / });
    await user.click(botones[0]);
    expect(clic).toHaveBeenCalled();
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent(/exportados en donante_DON-\d+\.json/);
    clic.mockRestore();
  });

  it('cancelar la supresión no modifica el Estado', async () => {
    const user = userEvent.setup();
    montar(<DonantesPanel />);
    const filas = screen.getAllByRole('row').length;
    await user.click(screen.getAllByRole('button', { name: /^Suprimir donante / })[0]);
    expect(screen.getByRole('dialog')).toHaveTextContent(/conservar|conservación/i);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getAllByRole('row')).toHaveLength(filas);
  });

  it('confirmar la supresión elimina el donante y lo anuncia', async () => {
    const user = userEvent.setup();
    montar(<DonantesPanel />);
    const filas = screen.getAllByRole('row').length;
    await user.click(screen.getAllByRole('button', { name: /^Suprimir donante / })[0]);
    await user.click(screen.getByRole('button', { name: 'Confirmar supresión' }));
    expect(screen.getAllByRole('row')).toHaveLength(filas - 1);
    expect(screen.getByRole('status')).toHaveTextContent(/eliminados/);
  });
});

describe('Accesibilidad (axe)', () => {
  it('la aplicación completa no tiene violaciones en el panel activo', async () => {
    const { container } = montar(<App />);
    const r = await axe(container, { rules: { region: { enabled: false } } });
    expect(r.violations).toEqual([]);
  });

  it('el panel de donantes y los modales no tienen violaciones', async () => {
    const user = userEvent.setup();
    const { container } = montar(
      <>
        <DonantesPanel />
        <FooterLegal />
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Aviso Legal' }));
    const r = await axe(container, { rules: { region: { enabled: false } } });
    expect(r.violations).toEqual([]);
  });

  it.each([
    ['Entidad', EntidadPanel],
    ['Donaciones', DonacionesPanel],
  ])('el panel %s no tiene violaciones', async (_n, Panel) => {
    const { container } = montar(<Panel />);
    const r = await axe(container, { rules: { region: { enabled: false } } });
    expect(r.violations).toEqual([]);
  });
});