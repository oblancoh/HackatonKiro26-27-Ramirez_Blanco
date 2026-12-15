import { normalizarNIF, validarNIF, validarFormatoNIFJuridica } from './nif.js';

export const VERSION_POLITICA = 'v1.0-demo';
export const MSG_OBLIGATORIO = 'Este campo es obligatorio';
export const MSG_NIF_INVALIDO = 'NIF no válido';
export const MSG_NIF_DUPLICADO = 'Ya existe un donante con este NIF';
export const MSG_PROVINCIA = 'Introduzca un código de provincia de dos dígitos entre 01 y 52';
export const MSG_CONSENTIMIENTO = 'Debe aceptar la política de privacidad';
export const MSG_NIF_ENTIDAD =
  'El NIF debe tener una letra de la A a la W, 7 dígitos y un carácter de control';

const vacio = (v) => String(v ?? '').trim() === '';

/** Código de provincia: dos dígitos entre 01 y 52. */
export function validarProvincia(valor) {
  return /^(0[1-9]|[1-4]\d|5[0-2])$/.test(String(valor ?? ''));
}

/** Errores por campo de la ficha de la entidad ({} si es válida). */
export function validarEntidad(datos) {
  const errores = {};
  for (const campo of ['denominacion', 'nif', 'domicilioFiscal']) {
    if (vacio(datos[campo])) errores[campo] = MSG_OBLIGATORIO;
  }
  if (!errores.nif && !validarFormatoNIFJuridica(datos.nif)) errores.nif = MSG_NIF_ENTIDAD;
  return errores;
}

/** Siguiente id consecutivo `DON-NNN` al mayor existente. */
export function siguienteIdDonante(estado) {
  const maximo = estado.donantes.reduce((m, d) => {
    const n = /^DON-(\d+)$/.exec(d.id ?? '');
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return `DON-${String(maximo + 1).padStart(3, '0')}`;
}

/** NIF ya usado por otro donante (comparación normalizada). */
export function nifDuplicado(donantes, nif) {
  const n = normalizarNIF(nif);
  return donantes.some((d) => normalizarNIF(d.nif) === n);
}

/** Errores por campo del alta de donante ({} si es válida). */
export function validarDonante(datos, donantes, consentimiento) {
  const errores = {};
  for (const campo of ['nombreRazonSocial', 'nif', 'domicilioFiscal']) {
    if (vacio(datos[campo])) errores[campo] = MSG_OBLIGATORIO;
  }
  if (!errores.nif) {
    if (!validarNIF(datos.nif)) errores.nif = MSG_NIF_INVALIDO;
    else if (nifDuplicado(donantes, datos.nif)) errores.nif = MSG_NIF_DUPLICADO;
  }
  if (!validarProvincia(datos.codigoProvincia)) errores.codigoProvincia = MSG_PROVINCIA;
  if (!consentimiento) errores.consentimiento = MSG_CONSENTIMIENTO;
  return errores;
}

/** Construye el donante a persistir con el registro RGPD del consentimiento. */
export function construirDonante(datos, estado, ahora = new Date()) {
  return {
    id: siguienteIdDonante(estado),
    tipo: datos.tipo,
    nombreRazonSocial: datos.nombreRazonSocial.trim(),
    nif: normalizarNIF(datos.nif),
    domicilioFiscal: datos.domicilioFiscal.trim(),
    codigoProvincia: datos.codigoProvincia,
    email: String(datos.email ?? '').trim(),
    periodicidad: datos.periodicidad,
    rgpd: {
      consentimientoAceptado: true,
      fechaConsentimiento: ahora.toISOString(),
      versionPolitica: VERSION_POLITICA,
    },
  };
}
