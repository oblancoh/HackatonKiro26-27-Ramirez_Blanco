import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { AppStateProvider } from './context/AppStateContext.jsx';
import { obtenerSemilla } from './utils/storage.js';

function renderApp() {
  return render(
    <AppStateProvider estadoInicial={obtenerSemilla()}>
      <App />
    </AppStateProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  delete URL.createObjectURL;
  delete URL.revokeObjectURL;
});

describe('integración de los paneles fiscal y de certificados', () => {
  it('muestra ambos componentes con los datos y acciones del contexto', async () => {
    const user = userEvent.setup();
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderApp();

    await user.click(screen.getByRole('tab', { name: 'Certificados' }));
    expect(screen.queryByText(/Datos cargados:/)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Donación a certificar'), 'CERT-2024-001');
    expect(screen.getAllByText('Asociación Cultural Atrapavientos (Entorno Demo)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Elena Marco Benedí').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Imprimir / Guardar PDF' }));
    expect(imprimir).toHaveBeenCalledOnce();
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent(
      'Abierto el diálogo de impresión del certificado',
    );

    await user.click(screen.getByRole('tab', { name: 'Simulador IRPF y Modelo 182' }));
    expect(screen.getByRole('heading', { name: /Simulador de deducción fiscal/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Elena Marco Benedí/ })).toBeInTheDocument();
    expect(screen.getAllByText('Elena Marco Benedí').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Datos cargados:/)).not.toBeInTheDocument();

    const crearUrl = vi.fn(() => 'blob:modelo182');
    const revocarUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: crearUrl });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revocarUrl });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await user.click(screen.getByRole('button', { name: 'Descargar CSV Modelo 182' }));
    expect(crearUrl).toHaveBeenCalledOnce();
    expect(revocarUrl).toHaveBeenCalledWith('blob:modelo182');
    expect(
      screen.getByText('Modelo 182 descargado en formato CSV', { selector: '[role="status"]' }),
    ).toBeInTheDocument();
  });
});
