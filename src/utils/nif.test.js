import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  normalizarNIF,
  validarDNI,
  validarNIE,
  validarCIF,
  validarNIF,
  validarFormatoNIFJuridica,
  enmascararNIF,
} from './nif.js';

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const ALFABETO = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
const MAYUSCULAS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

const pad = (n, long) => String(n).padStart(long, '0');
const digitos = (long) =>
  fc.integer({ min: 0, max: 10 ** long - 1 }).map((n) => pad(n, long));

// Generadores de NIF válidos
const dniArb = fc
  .integer({ min: 0, max: 99999999 })
  .map((n) => pad(n, 8) + LETRAS[n % 23]);
const nieArb = fc
  .tuple(fc.constantFrom('X', 'Y', 'Z'), digitos(7))
  .map(([p, d]) => p + d + LETRAS[Number('XYZ'.indexOf(p) + d) % 23]);

const INICIALES = [...'ABCDEFGHJNPQRSUVW'];
/** Conjunto de caracteres de control válidos, calculado de forma independiente al módulo. */
function controlesValidosCIF(inicial, siete) {
  let suma = 0;
  [...siete].forEach((c, i) => {
    const d = Number(c);
    suma += i % 2 === 0 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][d] : d;
  });
  const digito = (10 - (suma % 10)) % 10;
  const letra = 'JABCDEFGHI'[digito];
  if ('ABEH'.includes(inicial)) return [String(digito)];
  if ('KPQSNRW'.includes(inicial)) return [letra];
  return [String(digito), letra];
}
const cifArb = fc
  .tuple(fc.constantFrom(...INICIALES), digitos(7))
  .chain(([i, d]) =>
    fc
      .constantFrom(...controlesValidosCIF(i, d))
      .map((c) => ({ nif: i + d + c, inicial: i, siete: d })),
  );

describe('P6: validación de DNI', () => {
  it('es válido con la letra correcta y no con cualquier otra', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 99999999 }),
        fc.constantFrom(...MAYUSCULAS),
        (n, otra) => {
          const correcta = LETRAS[n % 23];
          expect(validarDNI(pad(n, 8) + correcta)).toBe(true);
          if (otra !== correcta) expect(validarDNI(pad(n, 8) + otra)).toBe(false);
        },
      ),
    );
  });
});

describe('P7: validación de NIE', () => {
  it('es válido con la letra de control correcta y no con otra', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('X', 'Y', 'Z'),
        digitos(7),
        fc.constantFrom(...MAYUSCULAS),
        (p, d, otra) => {
          const correcta = LETRAS[Number('XYZ'.indexOf(p) + d) % 23];
          expect(validarNIE(p + d + correcta)).toBe(true);
          if (otra !== correcta) expect(validarNIE(p + d + otra)).toBe(false);
        },
      ),
    );
  });
});

describe('P8: validación de CIF', () => {
  it('es válido con el control oficial e inválido con un carácter alterado', () => {
    fc.assert(
      fc.property(cifArb, fc.constantFrom(...ALFABETO), ({ nif, inicial, siete }, alterado) => {
        expect(validarCIF(nif)).toBe(true);
        const validos = controlesValidosCIF(inicial, siete);
        if (!validos.includes(alterado)) expect(validarCIF(inicial + siete + alterado)).toBe(false);
      }),
    );
  });
});

describe('P9: normalización de NIF', () => {
  it('espacios, guiones y minúsculas no alteran la validez y la forma canónica es estable', () => {
    const validoArb = fc.oneof(dniArb, nieArb, cifArb.map((c) => c.nif));
    const ruidoArb = fc.array(fc.constantFrom('', ' ', '-'), { minLength: 10, maxLength: 10 });
    const casoArb = fc.array(fc.boolean(), { minLength: 9, maxLength: 9 });
    fc.assert(
      fc.property(validoArb, ruidoArb, casoArb, (nif, ruido, caso) => {
        let sucio = '';
        [...nif].forEach((c, i) => {
          sucio += ruido[i] + (caso[i] ? c.toLowerCase() : c);
        });
        sucio += ruido[9];
        expect(normalizarNIF(sucio)).toBe(nif);
        expect(validarNIF(sucio)).toBe(true);
      }),
    );
  });
});

describe('P13: formato de NIF de entidad', () => {
  it('acepta letra A-W + 7 dígitos + control alfanumérico y rechaza el resto', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...MAYUSCULAS),
        digitos(7),
        fc.constantFrom(...ALFABETO),
        (l, d, c) => {
          expect(validarFormatoNIFJuridica(l + d + c)).toBe(l <= 'W');
        },
      ),
    );
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(...ALFABETO), { maxLength: 11 }).map((a) => a.join('')),
        (s) => {
          expect(validarFormatoNIFJuridica(s)).toBe(/^[A-W]\d{7}[0-9A-Z]$/.test(s));
        },
      ),
    );
  });
});

describe('P16: enmascarado de NIF', () => {
  it('para 9 caracteres devuelve *** + chars 5º a 8º + *', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 9, maxLength: 9 }), (s) => {
        const m = enmascararNIF(s);
        expect(m).toHaveLength(8);
        expect(m.startsWith('***')).toBe(true);
        expect(m.endsWith('*')).toBe(true);
        expect(m.slice(3, 7)).toBe(s.slice(4, 8));
      }),
    );
  });

  it('ejemplo: 00000001R -> ***0001*', () => {
    expect(enmascararNIF('00000001R')).toBe('***0001*');
  });
});
