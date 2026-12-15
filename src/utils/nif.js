const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CIF = 'JABCDEFGHI';

/** Letras iniciales de persona jurídica admitidas (A a W). */
const INICIALES_CIF = 'ABCDEFGHJNPQRSUVW';
/** Control obligatoriamente numérico / obligatoriamente letra según la letra inicial. */
const CIF_SOLO_DIGITO = 'ABEH';
const CIF_SOLO_LETRA = 'KPQSNRW';

/** Mayúsculas y sin espacios ni guiones. */
export function normalizarNIF(valor) {
  return String(valor ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
}

export function validarDNI(nif) {
  const v = normalizarNIF(nif);
  if (!/^\d{8}[A-Z]$/.test(v)) return false;
  return LETRAS_DNI[Number(v.slice(0, 8)) % 23] === v[8];
}

export function validarNIE(nif) {
  const v = normalizarNIF(nif);
  if (!/^[XYZ]\d{7}[A-Z]$/.test(v)) return false;
  const numero = Number('XYZ'.indexOf(v[0]) + v.slice(1, 8));
  return LETRAS_DNI[numero % 23] === v[8];
}

/** Dígito de control del CIF a partir de los 7 dígitos centrales. */
export function digitoControlCIF(siete) {
  let suma = 0;
  for (let i = 0; i < 7; i += 1) {
    const d = Number(siete[i]);
    if (i % 2 === 0) {
      const doble = d * 2;
      suma += Math.floor(doble / 10) + (doble % 10);
    } else {
      suma += d;
    }
  }
  return (10 - (suma % 10)) % 10;
}

export function validarCIF(nif) {
  const v = normalizarNIF(nif);
  if (!/^[A-Z]\d{7}[0-9A-Z]$/.test(v) || !INICIALES_CIF.includes(v[0])) return false;
  const digito = digitoControlCIF(v.slice(1, 8));
  const letra = LETRAS_CIF[digito];
  const control = v[8];
  if (CIF_SOLO_DIGITO.includes(v[0])) return control === String(digito);
  if (CIF_SOLO_LETRA.includes(v[0])) return control === letra;
  return control === String(digito) || control === letra;
}

export function validarNIF(nif) {
  return validarDNI(nif) || validarNIE(nif) || validarCIF(nif);
}

/** Formato de NIF de persona jurídica: letra A-W + 7 dígitos + carácter de control alfanumérico. */
export function validarFormatoNIFJuridica(nif) {
  return /^[A-W]\d{7}[0-9A-Z]$/.test(normalizarNIF(nif));
}

/** 9 caracteres -> "***" + caracteres 5.º a 8.º + "*". */
export function enmascararNIF(nif) {
  const v = String(nif ?? '');
  if (v.length !== 9) return v;
  return `***${v.slice(4, 8)}*`;
}
