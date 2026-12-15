import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  validarProvincia,
  validarDonante,
  validarEntidad,
  construirDonante,
  siguienteIdDonante,
  nifDuplicado,
  VERSION_POLITICA,
  MSG_NIF_DUPLICADO,
  MSG_NIF_INVALIDO,
  MSG_CONSENTIMIENTO,
} from './donantes.js';

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const dniArb = fc
  .integer({ min: 0, max: 99999999 })
  .map((n) => String(n).padStart(8, '0') + LETRAS[n % 23]);
const textoNoVacio = fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,15}$/);
const provinciaArb = fc.integer({ min: 1, max: 52 }).map((n) => String(n).padStart(2, '0'));

const donanteBase = (extra = {}) =>
  fc.record({
    tipo: fc.constantFrom('fisica', 'juridica'),
    nombreRazonSocial: textoNoVacio,
    nif: dniArb,
    domicilioFiscal: textoNoVacio,
    codigoProvincia: provinciaArb,
    email: fc.constant('demo@ejemplo.es'),
    periodicidad: fc.constantFrom('puntual', 'mensual', 'trimestral', 'anual'),
    ...extra,
  });

const idsArb = fc.uniqueArray(fc.integer({ min: 1, max: 999 }), { maxLength: 8 });
const estadoConIds = (nums) => ({
  entidad: {},
  donantes: nums.map((n) => ({ id: `DON-${String(n).padStart(3, '0')}`, nif: 'X' })),
  donaciones: [],
});

describe('P10: NIF duplicado', () => {
  it('rechaza un alta cuyo NIF normalizado coincide con el de un donante existente', () => {
    fc.assert(
      fc.property(donanteBase(), donanteBase(), fc.boolean(), (existente, nuevo, ruido) => {
        const donantes = [{ ...existente, id: 'DON-001' }];
        const nif = ruido ? ` ${existente.nif.toLowerCase().replace(/^(.{4})/, '$1-')} ` : existente.nif;
        const errores = validarDonante({ ...nuevo, nif }, donantes, true);
        expect(nifDuplicado(donantes, nif)).toBe(true);
        expect(errores.nif).toBe(MSG_NIF_DUPLICADO);
      }),
    );
  });
});

describe('P11: código de provincia', () => {
  it('acepta si y solo si son dos dígitos entre 01 y 52', () => {
    const candidato = fc.oneof(
      fc.string({ maxLength: 4 }),
      fc.integer({ min: 0, max: 120 }).map((n) => String(n).padStart(2, '0')),
      fc.integer({ min: 0, max: 120 }).map(String),
    );
    fc.assert(
      fc.property(candidato, (s) => {
        const esperado = /^\d{2}$/.test(s) && Number(s) >= 1 && Number(s) <= 52;
        expect(validarProvincia(s)).toBe(esperado);
      }),
    );
  });
});

describe('P12: obligatorios, NIF y consentimiento en el alta', () => {
  it('la validación falla si y solo si falta un obligatorio, el NIF es inválido o no hay consentimiento', () => {
    const campoArb = fc.oneof(textoNoVacio, fc.constantFrom('', '   '));
    const nifArb = fc.oneof(dniArb, fc.constantFrom('', '12345678A', 'ZZZ', '00000001R'));
    fc.assert(
      fc.property(
        campoArb,
        nifArb,
        campoArb,
        fc.boolean(),
        (nombre, nif, domicilio, consentimiento) => {
          const datos = {
            tipo: 'fisica',
            nombreRazonSocial: nombre,
            nif,
            domicilioFiscal: domicilio,
            codigoProvincia: '50',
            email: '',
            periodicidad: 'puntual',
          };
          const nifValido = /^\d{8}[A-Z]$/.test(nif) && LETRAS[Number(nif.slice(0, 8)) % 23] === nif[8];
          const debeFallar =
            nombre.trim() === '' || domicilio.trim() === '' || !nifValido || !consentimiento;
          const errores = validarDonante(datos, [], consentimiento);
          expect(Object.keys(errores).length > 0).toBe(debeFallar);
          if (!consentimiento) expect(errores.consentimiento).toBe(MSG_CONSENTIMIENTO);
          if (nif.trim() !== '' && !nifValido) expect(errores.nif).toBe(MSG_NIF_INVALIDO);
        },
      ),
    );
  });

  it('la ficha de entidad exige denominación, NIF y domicilio no vacíos', () => {
    const campoArb = fc.oneof(textoNoVacio, fc.constantFrom('', '  '));
    fc.assert(
      fc.property(campoArb, campoArb, (den, dom) => {
        const errores = validarEntidad({ denominacion: den, nif: 'G99000001', domicilioFiscal: dom });
        expect('denominacion' in errores).toBe(den.trim() === '');
        expect('domicilioFiscal' in errores).toBe(dom.trim() === '');
        expect('nif' in errores).toBe(false);
      }),
    );
  });
});

describe('P14: registro RGPD del consentimiento', () => {
  it('guarda consentimiento, fecha ISO 8601 del reloj y versión de política', () => {
    fc.assert(
      fc.property(
        donanteBase(),
        fc.date({ min: new Date('2000-01-01'), max: new Date('2100-01-01'), noInvalidDate: true }),
        (datos, ahora) => {
          const d = construirDonante(datos, estadoConIds([]), ahora);
          expect(d.rgpd).toEqual({
            consentimientoAceptado: true,
            fechaConsentimiento: ahora.toISOString(),
            versionPolitica: VERSION_POLITICA,
          });
          expect(d.rgpd.versionPolitica).toBe('v1.0-demo');
          expect(d.rgpd.fechaConsentimiento).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
        },
      ),
    );
  });
});

describe('P15: id de donante consecutivo', () => {
  it('devuelve DON- con el máximo + 1 a 3 cifras sin colisionar', () => {
    fc.assert(
      fc.property(idsArb, (nums) => {
        const estado = estadoConIds(nums);
        const id = siguienteIdDonante(estado);
        const max = nums.length ? Math.max(...nums) : 0;
        expect(id).toBe(`DON-${String(max + 1).padStart(3, '0')}`);
        expect(estado.donantes.some((d) => d.id === id)).toBe(false);
      }),
    );
  });
});
