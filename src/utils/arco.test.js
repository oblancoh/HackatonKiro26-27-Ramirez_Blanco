import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { exportarDonanteJSON, nombreFicheroDonante } from './arco.js';
import { eliminarDonante } from './storage.js';

const donanteArb = (id) =>
  fc.record({
    id: fc.constant(id),
    tipo: fc.constantFrom('fisica', 'juridica'),
    nombreRazonSocial: fc.string(),
    nif: fc.string(),
    domicilioFiscal: fc.string(),
    codigoProvincia: fc.constantFrom('28', '50', '08'),
    email: fc.string(),
    periodicidad: fc.constantFrom('puntual', 'mensual', 'trimestral', 'anual'),
    rgpd: fc.record({
      consentimientoAceptado: fc.boolean(),
      fechaConsentimiento: fc.constant('2025-01-01T00:00:00.000Z'),
      versionPolitica: fc.constant('v1.0-demo'),
    }),
  });

const estadoArb = fc
  .integer({ min: 1, max: 6 })
  .chain((n) => {
    const ids = Array.from({ length: n }, (_, i) => `DON-${String(i + 1).padStart(3, '0')}`);
    return fc.record({
      entidad: fc.constant({}),
      donantes: fc.tuple(...ids.map(donanteArb)),
      donaciones: fc.array(
        fc.record({
          id: fc.string(),
          donanteId: fc.constantFrom(...ids),
          ejercicio: fc.integer({ min: 2020, max: 2030 }),
          fecha: fc.constant('2025-01-01'),
          importe: fc.integer({ min: 1, max: 100000 }).map((c) => c / 100),
          formaPago: fc.constant('transferencia'),
          proyecto: fc.string(),
          irrevocable: fc.constant(true),
        }),
        { maxLength: 15 },
      ),
      idx: fc.integer({ min: 0, max: n - 1 }),
    });
  });

describe('P31: exportación JSON de derechos ARCO', () => {
  it('el JSON contiene el donante completo y exactamente sus donaciones', () => {
    fc.assert(
      fc.property(estadoArb, ({ idx, ...estado }) => {
        const donante = estado.donantes[idx];
        const json = JSON.parse(exportarDonanteJSON(estado, donante.id));
        expect(json.donante).toEqual(donante);
        expect(json.donaciones).toEqual(
          estado.donaciones.filter((d) => d.donanteId === donante.id),
        );
      }),
    );
  });

  it('nombre de fichero donante_<id>.json', () => {
    expect(nombreFicheroDonante('DON-004')).toBe('donante_DON-004.json');
  });
});

describe('P32: supresión de donante', () => {
  it('elimina al donante y sus donaciones y deja el resto intacto', () => {
    fc.assert(
      fc.property(estadoArb, ({ idx, ...estado }) => {
        const id = estado.donantes[idx].id;
        const res = eliminarDonante(estado, id);
        expect(res.donantes.some((d) => d.id === id)).toBe(false);
        expect(res.donaciones.some((d) => d.donanteId === id)).toBe(false);
        expect(res.donantes).toEqual(estado.donantes.filter((d) => d.id !== id));
        expect(res.donaciones).toEqual(estado.donaciones.filter((d) => d.donanteId !== id));
      }),
    );
  });
});