import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DonantesPanel from './DonantesPanel.jsx';
import EntidadPanel from './EntidadPanel.jsx';
import LiveRegion from './LiveRegion.jsx';
import { AppStateProvider } from '../context/AppStateContext.jsx';

const montar = (ui) =>
  render(
    <AppStateProvider>
      {ui}
      <LiveRegion />
    </AppStateProvider>,
  );

describe('DonantesPanel', () => {
  it('muestra la casilla de consentimiento desmarcada y el NIF enmascarado', () => {
    montar(<DonantesPanel />);
    expect(screen.getByLabelText(/acepto la política de privacidad/i)).not.toBeChecked();
    expect(screen.getAllByText('***0001*').length).toBeGreaterThan(0);
  });

  it('sin consentimiento muestra el error accesible y no crea el donante', async () => {
    const user = userEvent.setup();
    montar(<DonantesPanel />);
    await user.type(screen.getByLabelText('Nombre o razón social'), 'Nueva Persona Demo');
    await user.type(screen.getByLabelText('NIF'), '00000010X');
    await user.type(screen.getByLabelText('Domicilio fiscal'), 'Calle Demo 1');
    await user.type(screen.getByLabelText(/Código de provincia/), '50');
    await user.click(screen.getByRole('button', { name: 'Dar de alta' }));
    const casilla = screen.getByLabelText(/acepto la política de privacidad/i);
    expect(casilla).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Debe aceptar la política de privacidad')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Debe aceptar la política de privacidad');
  });

  it('un alta válida crea el donante con id consecutivo y consentimiento', async () => {
    const user = userEvent.setup();
    montar(<DonantesPanel />);
    const antes = screen.getAllByRole('row').length;
    await user.type(screen.getByLabelText('Nombre o razón social'), 'Nueva Persona Demo');
    await user.type(screen.getByLabelText('NIF'), '00000010X');
    await user.type(screen.getByLabelText('Domicilio fiscal'), 'Calle Demo 1');
    await user.type(screen.getByLabelText(/Código de provincia/), '50');
    await user.click(screen.getByLabelText(/acepto la política de privacidad/i));
    await user.click(screen.getByRole('button', { name: 'Dar de alta' }));
    expect(screen.getAllByRole('row')).toHaveLength(antes + 1);
    const fila = screen.getByText('Nueva Persona Demo').closest('tr');
    expect(within(fila).getByText('v1.0-demo')).toBeInTheDocument();
    expect(within(fila).getByText('***0010*')).toBeInTheDocument();
  });

  it('NIF inválido muestra "NIF no válido" vinculado con aria-describedby', async () => {
    const user = userEvent.setup();
    montar(<DonantesPanel />);
    await user.type(screen.getByLabelText('NIF'), '12345678A');
    await user.click(screen.getByRole('button', { name: 'Dar de alta' }));
    const nif = screen.getByLabelText('NIF');
    expect(nif).toHaveAttribute('aria-invalid', 'true');
    expect(nif.getAttribute('aria-describedby')).toBe('don-nif-error');
    expect(screen.getByText('NIF no válido')).toBeInTheDocument();
  });
});

describe('EntidadPanel', () => {
  it('indica la acogida a la Ley 49/2002 y confirma el guardado por aria-live', async () => {
    const user = userEvent.setup();
    montar(<EntidadPanel />);
    expect(screen.getByText(/Entidad acogida al régimen fiscal de la Ley 49\/2002/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Guardar entidad' }));
    expect(screen.getByRole('status')).toHaveTextContent('Datos de la entidad guardados');
  });

  it('impide guardar con campos vacíos o NIF con formato inválido', async () => {
    const user = userEvent.setup();
    montar(<EntidadPanel />);
    await user.clear(screen.getByLabelText('Denominación'));
    await user.clear(screen.getByLabelText('NIF'));
    await user.click(screen.getByRole('button', { name: 'Guardar entidad' }));
    expect(screen.getByLabelText('Denominación')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('NIF')).toHaveAttribute('aria-invalid', 'true');
    await user.type(screen.getByLabelText('Denominación'), 'Demo');
    await user.type(screen.getByLabelText('NIF'), 'X1234567A');
    await user.click(screen.getByRole('button', { name: 'Guardar entidad' }));
    expect(screen.getByLabelText('NIF')).toHaveAttribute('aria-invalid', 'true');
  });
});
