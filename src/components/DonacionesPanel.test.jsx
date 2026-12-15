import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DonacionesPanel from './DonacionesPanel.jsx';
import LiveRegion from './LiveRegion.jsx';
import { AppStateProvider } from '../context/AppStateContext.jsx';
import { obtenerSemilla } from '../utils/storage.js';

const montar = () =>
  render(
    <AppStateProvider>
      <DonacionesPanel />
      <LiveRegion />
    </AppStateProvider>,
  );

describe('DonacionesPanel', () => {
  it('muestra el histórico con NIF enmascarado, importes es-ES y contador', () => {
    montar();
    expect(screen.getAllByText('***0001*').length).toBeGreaterThan(0);
    expect(screen.getByText('1.200,00 €')).toBeInTheDocument();
    expect(screen.getByTestId('resumen-historico')).toHaveTextContent(/^\d+ donaciones · Total:/);
  });

  it('filtra por donante y vuelve a "Todos"', async () => {
    const user = userEvent.setup();
    montar();
    const total = screen.getAllByRole('row').length;
    await user.selectOptions(screen.getByLabelText('Filtrar por donante'), 'DON-001');
    const filas = screen.getAllByRole('row');
    expect(filas.length).toBe(4); // cabecera + 3 donaciones de DON-001
    expect(screen.getByTestId('resumen-historico')).toHaveTextContent('3 donaciones · Total: 1.050,00 €');
    await user.selectOptions(screen.getByLabelText('Filtrar por donante'), 'todos');
    expect(screen.getAllByRole('row')).toHaveLength(total);
  });

  it('muestra el mensaje de vacío cuando el filtro no tiene resultados', async () => {
    const user = userEvent.setup();
    const estado = obtenerSemilla();
    estado.donaciones = estado.donaciones.filter((d) => d.donanteId !== 'DON-002');
    render(
      <AppStateProvider estadoInicial={estado}>
        <DonacionesPanel />
      </AppStateProvider>,
    );
    await user.selectOptions(screen.getByLabelText('Filtrar por donante'), 'DON-002');
    expect(screen.getByText('No hay donaciones para el filtro seleccionado')).toBeInTheDocument();
    expect(screen.getByTestId('resumen-historico')).toHaveTextContent('0 donaciones · Total: 0,00 €');
  });

  it('registra una donación puntual con id consecutivo y la anuncia', async () => {
    const user = userEvent.setup();
    montar();
    await user.selectOptions(screen.getByLabelText('Donante'), 'DON-002');
    await user.type(screen.getByLabelText('Fecha'), '2025-03-20');
    await user.type(screen.getByLabelText('Importe (€)'), '75,50');
    await user.click(screen.getByRole('button', { name: 'Registrar donación' }));
    const fila = screen.getByText('CERT-2025-003').closest('tr');
    expect(within(fila).getByText('75,50 €')).toBeInTheDocument();
    expect(within(fila).getByText('2025')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Donación CERT-2025-003 registrada');
  });

  it('importe inválido y fecha vacía muestran errores accesibles', async () => {
    const user = userEvent.setup();
    montar();
    await user.type(screen.getByLabelText('Importe (€)'), '1,234');
    await user.click(screen.getByRole('button', { name: 'Registrar donación' }));
    const importe = screen.getByLabelText('Importe (€)');
    expect(importe).toHaveAttribute('aria-invalid', 'true');
    expect(importe.getAttribute('aria-describedby')).toContain('dnc-importe-error');
    expect(screen.getByLabelText('Fecha')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Donante')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Hay errores en el formulario');
  });

  it('una donación periódica genera cuotas y actualiza la periodicidad del donante', async () => {
    const user = userEvent.setup();
    montar();
    await user.selectOptions(screen.getByLabelText('Donante'), 'DON-002');
    await user.type(screen.getByLabelText('Fecha'), '2025-01-15');
    await user.type(screen.getByLabelText('Importe (€)'), '20');
    await user.selectOptions(screen.getByLabelText('Tipo de donación'), 'periodica');
    await user.selectOptions(screen.getByLabelText('Periodicidad'), 'trimestral');
    await user.clear(screen.getByLabelText('Número de cuotas'));
    await user.type(screen.getByLabelText('Número de cuotas'), '3');
    await user.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getByText('15/01/2025')).toBeInTheDocument();
    expect(screen.getByText('15/04/2025')).toBeInTheDocument();
    expect(screen.getByText('15/07/2025')).toBeInTheDocument();
    const guardado = JSON.parse(localStorage.getItem('atrapavientos.estado'));
    expect(guardado.donantes.find((d) => d.id === 'DON-002').periodicidad).toBe('trimestral');
    expect(guardado.donaciones.filter((d) => d.ejercicio === 2025 && d.donanteId === 'DON-002')).toHaveLength(3);
  });

  it('rechaza cuotas futuras e indica el máximo permitido', async () => {
    const user = userEvent.setup();
    montar();
    const hoy = new Date();
    const inicio = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    await user.selectOptions(screen.getByLabelText('Donante'), 'DON-002');
    await user.type(screen.getByLabelText('Fecha'), inicio);
    await user.type(screen.getByLabelText('Importe (€)'), '20');
    await user.selectOptions(screen.getByLabelText('Tipo de donación'), 'periodica');
    await user.clear(screen.getByLabelText('Número de cuotas'));
    await user.type(screen.getByLabelText('Número de cuotas'), '3');
    await user.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getByLabelText('Número de cuotas')).toHaveAttribute('aria-invalid', 'true');
    expect(document.getElementById('dnc-cuotas-error')).toHaveTextContent(
      'El máximo de cuotas permitido es 1',
    );
  });
});
