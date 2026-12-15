import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import semilla from '../data/datosSinteticos.js';
import {
  CLAVE,
  ESQUEMA,
  cargarEstado,
  guardarEstado,
  crearDonante,
  crearDonacion,
  actualizarDonante,
  eliminarDonante,
  eliminarDonacion,
  obtenerDonante,
  obtenerDonacion,
  actualizarEntidad,
} from './storage.js';

// ---- Generadores ----
const texto = fc.string({ maxLength: 20 });
const registro = (claves, especiales = {}) =>
  fc
    .tuple(...claves.map((k) => (especiales[k] ?? texto)))
    .map((vals) => Object.fromEntries(claves.map((k, i) => [k, vals[i]])));

const rgpdArb = registro(ESQUEMA.rgpd, { consentimientoAceptado: fc.boolean() });
const entidadArb = registro(ESQUEMA.entidad, { acogidaLey49_2002: fc.boolean() });
const donanteArb = registro(ESQUEMA.donante, { rgpd: rgpdArb });
const donacionArb = registro(ESQUEMA.donacion, {
  ejercicio: fc.integer({ min: 2000, max: 2100 }),
  importe: fc.integer({ min: 1, max: 1000000 }).map((c) => c / 100),
  irrevocable: fc.constant(true),
});
const estadoArb = fc.record({
  entidad: entidadArb,
  donantes: fc.array(donanteArb, { maxLength: 6 }),
  donaciones: fc.array(donacionArb, { maxLength: 6 }),
});

const clavesExtra = fc
  .dictionary(texto, texto, { maxKeys: 5 })
  .map((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== '__proto__')));

beforeEach(() => localStorage.clear());

describe('P1: round trip de persistencia', () => {
  it('cargarEstado tras guardarEstado devuelve el mismo Estado', () => {
    fc.assert(
      fc.property(estadoArb, (e) => {
        guardarEstado(e);
        expect(cargarEstado()).toEqual(e);
      }),
    );
  });

  it('cada operación CRUD deja en localStorage exactamente el Estado en memoria', () => {
    fc.assert(
      fc.property(estadoArb, donanteArb, donacionArb, (e, d, c) => {
        const pasos = [
          (s) => crearDonante(s, d),
          (s) => crearDonacion(s, c),
          (s) => actualizarEntidad(s, { denominacion: 'X' }),
          (s) => eliminarDonante(s, d.id),
        ];
        let s = e;
        for (const paso of pasos) {
          s = paso(s);
          guardarEstado(s);
          expect(JSON.parse(localStorage.getItem(CLAVE))).toEqual(s);
        }
      }),
    );
  });
});

describe('P2: recuperación ante estado inválido', () => {
  const noJson = texto.filter((s) => {
    try {
      JSON.parse(s);
      return false;
    } catch {
      return true;
    }
  });

  it('cadenas que no son JSON devuelven la semilla', () => {
    fc.assert(
      fc.property(noJson, (s) => {
        localStorage.setItem(CLAVE, s);
        expect(cargarEstado()).toEqual(semilla);
      }),
    );
  });

  it('objetos sin alguna de las claves obligatorias devuelven la semilla', () => {
    const incompleto = fc
      .subarray(['entidad', 'donantes', 'donaciones'], { maxLength: 2 })
      .map((claves) => Object.fromEntries(claves.map((k) => [k, k === 'entidad' ? {} : []])));
    fc.assert(
      fc.property(incompleto, (o) => {
        localStorage.setItem(CLAVE, JSON.stringify(o));
        expect(cargarEstado()).toEqual(semilla);
      }),
    );
  });

  it('con localStorage vacío inicializa y persiste la semilla', () => {
    expect(cargarEstado()).toEqual(semilla);
    expect(JSON.parse(localStorage.getItem(CLAVE))).toEqual(semilla);
  });
});

describe('P3: saneado al esquema de la semilla', () => {
  it('solo se persisten claves del esquema al crear y actualizar', () => {
    fc.assert(
      fc.property(estadoArb, donanteArb, donacionArb, clavesExtra, (e, d, c, extra) => {
        let s = crearDonante(e, { ...d, ...extra });
        s = crearDonacion(s, { ...c, ...extra });
        s = actualizarDonante(s, d.id, extra);
        for (const reg of s.donantes) {
          expect(Object.keys(reg).every((k) => ESQUEMA.donante.includes(k))).toBe(true);
        }
        for (const reg of s.donaciones) {
          expect(Object.keys(reg).every((k) => ESQUEMA.donacion.includes(k))).toBe(true);
        }
      }),
    );
  });

  it('al cargar se descartan claves ajenas al esquema', () => {
    fc.assert(
      fc.property(estadoArb, clavesExtra, (e, extra) => {
        const sucio = {
          entidad: { ...e.entidad, ...extra },
          donantes: e.donantes.map((d) => ({ ...d, ...extra })),
          donaciones: e.donaciones.map((d) => ({ ...d, ...extra })),
        };
        localStorage.setItem(CLAVE, JSON.stringify(sucio));
        expect(cargarEstado()).toEqual(e);
      }),
    );
  });
});

describe('P4: CRUD por id consistente', () => {
  it('crear y luego obtener devuelve el registro; eliminar lo deja indefinido sin tocar el resto', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.integer({ min: 1, max: 999 }), { minLength: 1, maxLength: 8 }),
        fc.nat(),
        (nums, k) => {
          let s = { entidad: semilla.entidad, donantes: [], donaciones: [] };
          const donantes = nums.map((n) => ({ ...semilla.donantes[0], id: `DON-${n}` }));
          const donaciones = nums.map((n) => ({ ...semilla.donaciones[0], id: `CERT-2024-${n}` }));
          donantes.forEach((d) => {
            s = crearDonante(s, d);
            expect(obtenerDonante(s, d.id)).toEqual(d);
          });
          donaciones.forEach((d) => {
            s = crearDonacion(s, d);
            expect(obtenerDonacion(s, d.id)).toEqual(d);
          });
          const i = k % nums.length;
          const antesDon = s.donantes.filter((d) => d.id !== donantes[i].id);
          const antesDonac = s.donaciones.filter((d) => d.id !== donaciones[i].id);
          const sinDonacion = eliminarDonacion(s, donaciones[i].id);
          expect(obtenerDonacion(sinDonacion, donaciones[i].id)).toBeUndefined();
          expect(sinDonacion.donaciones).toEqual(antesDonac);
          const sinDonante = eliminarDonante(s, donantes[i].id);
          expect(obtenerDonante(sinDonante, donantes[i].id)).toBeUndefined();
          expect(sinDonante.donantes).toEqual(antesDon);
        },
      ),
    );
  });
});
