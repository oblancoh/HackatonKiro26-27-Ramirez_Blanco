import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import ImpactDashboard, { calcularImpacto } from './ImpactDashboard.jsx';
import { obtenerSemilla } from '../utils/storage.js';

describe('ImpactDashboard', () => {
  it('calcula los cuatro indicadores a partir de las donaciones', () => {
    const impacto = calcularImpacto(obtenerSemilla().donaciones);

    expect(impacto).toEqual({
      total: 3150,
      donantesActivos: 5,
      donacionesRegistradas: 8,
      proyectoDestacado: 'Fondo General de Mecenazgo',
    });
  });

  it('presenta los KPI con etiquetas y valores accesibles', () => {
    render(<ImpactDashboard donaciones={obtenerSemilla().donaciones} />);
    const cuadro = screen.getByRole('region', { name: 'Cuadro de mando de impacto' });

    expect(within(cuadro).getByText(/3150,00/)).toBeInTheDocument();
    expect(within(cuadro).getByText('Donantes activos')).toBeInTheDocument();
    expect(within(cuadro).getByText('Donaciones registradas')).toBeInTheDocument();
    expect(within(cuadro).getByText('Fondo General de Mecenazgo')).toBeInTheDocument();
  });
});
