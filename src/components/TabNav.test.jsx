import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TabNav, { PESTANAS } from './TabNav.jsx';
import App from '../App.jsx';
import { AppStateProvider } from '../context/AppStateContext.jsx';

describe('P5: navegación circular por teclado', () => {
  it('Flecha derecha/izquierda mueven el foco a (i+1) mod 5 y (i+4) mod 5', () => {
    render(<TabNav activa="entidad" onSeleccionar={() => {}} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 4 }), (i) => {
        tabs[i].focus();
        fireEvent.keyDown(tabs[i], { key: 'ArrowRight' });
        expect(document.activeElement).toBe(tabs[(i + 1) % 5]);
        tabs[i].focus();
        fireEvent.keyDown(tabs[i], { key: 'ArrowLeft' });
        expect(document.activeElement).toBe(tabs[(i + 4) % 5]);
      }),
    );
  });

  it('Inicio y Fin mueven el foco a la primera y a la última pestaña', () => {
    render(<TabNav activa="entidad" onSeleccionar={() => {}} />);
    const tabs = screen.getAllByRole('tab');
    tabs[2].focus();
    fireEvent.keyDown(tabs[2], { key: 'Home' });
    expect(document.activeElement).toBe(tabs[0]);
    fireEvent.keyDown(tabs[0], { key: 'End' });
    expect(document.activeElement).toBe(tabs[4]);
  });
});

function renderApp() {
  return render(
    <AppStateProvider>
      <App />
    </AppStateProvider>,
  );
}

describe('App', () => {
  it('muestra banner, skip link, un único h1 y las 5 pestañas en orden', () => {
    renderApp();
    expect(
      screen.getByText('Entorno de demostración: todos los datos son sintéticos'),
    ).toBeInTheDocument();
    expect(screen.getByText('Saltar al contenido principal')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(
      PESTANAS.map((p) => p.titulo),
    );
  });

  it('activar una pestaña muestra su panel y oculta los demás', async () => {
    renderApp();
    const user = userEvent.setup();
    const tab = screen.getByRole('tab', { name: 'Donaciones' });
    await user.click(tab);
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(document.getElementById('panel-donaciones')).not.toHaveAttribute('hidden');
    expect(document.getElementById('panel-entidad')).toHaveAttribute('hidden');
    tab.blur();
    await user.click(screen.getByRole('tab', { name: 'Certificados' }));
    screen.getByRole('tab', { name: 'Entidad' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('tab', { name: 'Entidad' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard(' ');
    expect(screen.getByRole('tab', { name: 'Entidad' })).toHaveAttribute('aria-selected', 'true');
  });

  it('el interruptor de alto contraste fija y retira data-high-contrast y persiste', async () => {
    renderApp();
    const user = userEvent.setup();
    const boton = screen.getByRole('button', { name: 'Alto contraste' });
    expect(boton).toHaveAttribute('aria-pressed', 'false');
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveAttribute('data-high-contrast', 'true');
    expect(localStorage.getItem('atrapavientos.altoContraste')).toBe('true');
    await user.click(boton);
    expect(document.documentElement).not.toHaveAttribute('data-high-contrast');
  });

  it('restaura la preferencia de alto contraste al cargar', () => {
    localStorage.setItem('atrapavientos.altoContraste', 'true');
    renderApp();
    expect(document.documentElement).toHaveAttribute('data-high-contrast', 'true');
    expect(screen.getByRole('button', { name: 'Alto contraste' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
