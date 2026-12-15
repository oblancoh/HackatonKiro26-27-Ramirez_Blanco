import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  PROYECTO_LQI,
  proyectosDisponibles,
  validarImporte,
  validarFechaNoFutura,
  construirDonacionPuntual,
  siguienteIdDonacion,
  generarCuotas,
  fechasCuotas,
  filtrarHistorico,
  resumenHistorico,
  validarDonacion,
  MESES_POR_PERIODICIDAD,
} from './donaciones.js';
import { formatearDinero, formatearFecha } from './formato.js';

const pad = (n, l = 2) => String(n).padStart(l, '0');
const fechaArb = fc
  .record({
    a: fc.integer({ min: 2000, max: 2040 }),
    m: fc.integer({ min: 1, max: 12 }),
    d: fc.integer({ min: 1, max: 28 }),
  })
  .map(({ a, m, d }) => `${a}-${pad(m)}-${pad(d)}`);
const textoArb = fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,15}$/);
const donacionArb = fc.record({
  id: fc.integer({ min: 1, max: 999 }),
  donanteId: fc.constantFrom('DON-001', 'DON-002', 'DON-003'),
  fecha: fechaArb,
  importe: fc.integer({ min: 1, max: 1000000 }).map((c) => c / 100),
  proyecto: textoArb,
});
const donacionesArb = fc
  .array(donacionArb, { maxLength: 15 })
  .map((l) => l.map((d, i) => ({ ...d, id: `CERT-${d.fecha.slice(0, 4)}-${pad(i + 1, 3)}`, ejercicio: Number(d.fecha.slice(0, 4)) })));

describe('P17: catálogo de proyectos', () => {
  it('incluye LQI y los proyectos del estado sin duplicados', () => {
    fc.assert(
      fc.property(donacionesArb, (donaciones) => {
        const lista = proyectosDisponibles({ donaciones });
        expect(lista).toContain(PROYECTO_LQI);
        for (const d of donaciones) expect(lista).toContain(d.proyecto);
        expect(new Set(lista).size).toBe(lista.length);
      }),
    );
  });
});

describe('P18: validación de importe', () => {
  it('acepta importes positivos con hasta 2 decimales', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100000000 }), (c) => {
        expect(validarImporte(c / 100)).toBe(true);
        expect(validarImporte(String(c / 100).replace('.', ','))).toBe(true);
      }),
    );
  });
  it('rechaza cero, negativos y más de 2 decimales', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100000000 }).filter((c) => c % 10 !== 0),
        (c) => {
          expect(validarImporte(c / 1000)).toBe(false);
          expect(validarImporte(-c / 100)).toBe(false);
          expect(validarImporte(0)).toBe(false);
        },
      ),
    );
  });
  it('rechaza valores no numéricos', () => {
    for (const v of ['', 'abc', NaN, Infinity, null, undefined, '1,2,3']) {
      expect(validarImporte(v)).toBe(false);
    }
  });
});

describe('P19: validación de fecha de donación', () => {
  it('acepta si y solo si no es posterior a hoy', () => {
    fc.assert(
      fc.property(fechaArb, fechaArb, (fecha, hoy) => {
        expect(validarFechaNoFutura(fecha, hoy)).toBe(fecha <= hoy);
      }),
    );
  });
  it('rechaza fechas vacías o inexistentes', () => {
    expect(validarFechaNoFutura('', '2026-01-01')).toBe(false);
    expect(validarFechaNoFutura('2026-02-30', '2026-12-31')).toBe(false);
  });
});

describe('P20: ejercicio e irrevocabilidad', () => {
  it('ejercicio = año de la fecha e irrevocable = true', () => {
    fc.assert(
      fc.property(fechaArb, fc.integer({ min: 1, max: 100000 }), (fecha, c) => {
        const d = construirDonacionPuntual(
          { donanteId: 'DON-001', fecha, importe: String(c / 100), formaPago: 'Bizum', proyecto: PROYECTO_LQI },
          { donaciones: [] },
        );
        expect(d.ejercicio).toBe(Number(fecha.slice(0, 4)));
        expect(d.irrevocable).toBe(true);
        expect(d.importe).toBe(c / 100);
      }),
    );
  });
});

describe('P21: id de donación consecutivo por ejercicio', () => {
  it('devuelve el máximo del año más uno sin colisiones', () => {
    fc.assert(
      fc.property(
        donacionesArb,
        fc.integer({ min: 2000, max: 2040 }),
        fc.uniqueArray(fc.integer({ min: 1, max: 999 }), { maxLength: 6 }),
        (donaciones, ejercicio, extra) => {
          const con = [
            ...donaciones,
            ...extra.map((n) => ({ id: `CERT-${ejercicio}-${pad(n, 3)}` })),
          ];
          const id = siguienteIdDonacion({ donaciones: con }, ejercicio);
          const previos = con
            .map((d) => /^CERT-(\d{4})-(\d+)$/.exec(d.id))
            .filter((m) => m && Number(m[1]) === ejercicio)
            .map((m) => Number(m[2]));
          expect(id).toBe(`CERT-${ejercicio}-${pad(Math.max(0, ...previos) + 1, 3)}`);
          expect(con.some((d) => d.id === id)).toBe(false);
        },
      ),
    );
  });
});

describe('P22: generación de donaciones periódicas', () => {
  const base = { importe: '25,50', donanteId: 'DON-001', formaPago: 'Bizum', proyecto: PROYECTO_LQI };

  it('genera n cuotas de igual importe, fechas espaciadas e ids únicos', () => {
    fc.assert(
      fc.property(
        fechaArb,
        fc.constantFrom('mensual', 'trimestral', 'anual'),
        fc.integer({ min: 1, max: 12 }),
        donacionesArb,
        (fecha, periodicidad, cuotas, existentes) => {
          const r = generarCuotas({ ...base, fecha, periodicidad, cuotas }, { donaciones: existentes }, '2100-01-01');
          expect(r.ok).toBe(true);
          expect(r.donaciones).toHaveLength(cuotas);
          const paso = MESES_POR_PERIODICIDAD[periodicidad];
          const [a0, m0] = fecha.split('-').map(Number);
          r.donaciones.forEach((d, i) => {
            const [a, m, dia] = d.fecha.split('-').map(Number);
            expect(a * 12 + m - (a0 * 12 + m0)).toBe(i * paso);
            expect(dia).toBe(Number(fecha.slice(8)));
            expect(d.importe).toBe(25.5);
            expect(d.irrevocable).toBe(true);
            expect(d.ejercicio).toBe(a);
          });
          const ids = [...existentes, ...r.donaciones].map((d) => d.id);
          expect(new Set(ids).size).toBe(ids.length);
        },
      ),
    );
  });

  it('rechaza si la última cuota supera hoy e indica el máximo de cuotas', () => {
    fc.assert(
      fc.property(
        fechaArb,
        fc.constantFrom('mensual', 'trimestral', 'anual'),
        fc.integer({ min: 1, max: 11 }),
        fc.integer({ min: 1, max: 12 }),
        (fecha, periodicidad, tope, pedidas) => {
          const hoy = fechasCuotas(fecha, periodicidad, 12)[tope - 1];
          const r = generarCuotas({ ...base, fecha, periodicidad, cuotas: pedidas }, { donaciones: [] }, hoy);
          if (pedidas <= tope) {
            expect(r.ok).toBe(true);
          } else {
            expect(r.ok).toBe(false);
            expect(r.maxCuotas).toBe(tope);
            expect(r.error).toContain(String(tope));
          }
        },
      ),
    );
  });

  it('ajusta el día al último del mes (31 de enero + 1 mes)', () => {
    expect(fechasCuotas('2025-01-31', 'mensual', 3)).toEqual(['2025-01-31', '2025-02-28', '2025-03-31']);
  });

  it('rechaza un número de cuotas fuera de 1-12', () => {
    expect(generarCuotas({ ...base, fecha: '2020-01-01', periodicidad: 'mensual', cuotas: 13 }).ok).toBe(false);
  });
});

describe('P23: filtro e indicadores del histórico', () => {
  it('ordena por fecha desc., filtra por donante y suma importes', () => {
    fc.assert(
      fc.property(donacionesArb, fc.constantFrom('todos', 'DON-001', 'DON-002', 'DON-003'), (donaciones, filtro) => {
        const todas = filtrarHistorico(donaciones, 'todos');
        expect(todas).toHaveLength(donaciones.length);
        expect([...todas].map((d) => d.id).sort()).toEqual(donaciones.map((d) => d.id).sort());
        for (let i = 1; i < todas.length; i++) expect(todas[i - 1].fecha >= todas[i].fecha).toBe(true);

        const vista = filtrarHistorico(donaciones, filtro);
        const esperadas = filtro === 'todos' ? donaciones : donaciones.filter((d) => d.donanteId === filtro);
        expect(vista.map((d) => d.id).sort()).toEqual(esperadas.map((d) => d.id).sort());
        const r = resumenHistorico(vista);
        expect(r.cantidad).toBe(esperadas.length);
        expect(r.totalCentimos).toBe(esperadas.reduce((s, d) => s + Math.round(d.importe * 100), 0));
      }),
    );
  });
});

describe('validarDonacion y formato', () => {
  const donantes = [{ id: 'DON-001' }];
  const ok = {
    donanteId: 'DON-001',
    fecha: '2026-01-10',
    importe: '10',
    formaPago: 'Bizum',
    proyecto: PROYECTO_LQI,
    tipo: 'puntual',
  };
  it('acepta datos válidos y señala cada campo erróneo', () => {
    expect(validarDonacion(ok, donantes, '2026-06-01')).toEqual({});
    const e = validarDonacion({ ...ok, donanteId: 'X', fecha: '', importe: '0' }, donantes, '2026-06-01');
    expect(Object.keys(e).sort()).toEqual(['donanteId', 'fecha', 'importe']);
    expect(validarDonacion({ ...ok, fecha: '2027-01-01' }, donantes, '2026-06-01').fecha).toBeDefined();
  });
  it('formatea dinero es-ES y fechas dd/mm/aaaa', () => {
    expect(formatearDinero(1250)).toBe('1.250,00\u00A0€');
    expect(formatearDinero(0.5)).toBe('0,50\u00A0€');
    expect(formatearDinero(1234567.89)).toBe('1.234.567,89\u00A0€');
    expect(formatearFecha('2026-02-05')).toBe('05/02/2026');
  });
});
