export const PROYECTO_LQI = 'Libros que Importan (LQI)';
export const FORMAS_PAGO = [
  'Transferencia bancaria',
  'Domiciliación bancaria',
  'Tarjeta',
  'Bizum',
  'Efectivo',
];
export const MESES_POR_PERIODICIDAD = { mensual: 1, trimestral: 3, anual: 12 };
export const MAX_CUOTAS = 12;

export const MSG_OBLIGATORIO = 'Este campo es obligatorio';
export const MSG_IMPORTE = 'Introduzca un importe mayor que 0 con un máximo de 2 decimales';
export const MSG_FECHA_VACIA = 'Introduzca la fecha de la donación';
export const MSG_FECHA_FUTURA = 'La fecha no puede ser posterior a la fecha actual';
export const MSG_CUOTAS = 'Introduzca un número de cuotas entero entre 1 y 12';

const RE_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Fecha local de hoy como "AAAA-MM-DD". */
export function hoyISO(ahora = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${p(ahora.getMonth() + 1)}-${p(ahora.getDate())}`;
}

const aISO = (hoy) => (hoy instanceof Date ? hoyISO(hoy) : String(hoy ?? ''));

/** Fecha "AAAA-MM-DD" existente en el calendario. */
export function esFechaValida(fecha) {
  const m = RE_FECHA.exec(String(fecha ?? ''));
  if (!m) return false;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(a, mes - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === mes - 1 && f.getUTCDate() === d;
}

/** Acepta fechas existentes, no vacías y no posteriores a `hoy` (cadena ISO o Date). */
export function validarFechaNoFutura(fecha, hoy = new Date()) {
  return esFechaValida(fecha) && String(fecha) <= aISO(hoy);
}

/** Importe > 0 con como máximo 2 decimales (número o texto con punto o coma decimal). */
export function validarImporte(valor) {
  if (typeof valor !== 'number' && typeof valor !== 'string') return false;
  const texto = (typeof valor === 'number' ? String(valor) : valor.trim()).replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(texto)) return false;
  return Number(texto) > 0;
}

/** Convierte el importe validado (número o texto) a número en euros. */
export const parsearImporte = (valor) =>
  typeof valor === 'number' ? valor : Number(String(valor).trim().replace(',', '.'));

/** ["Libros que Importan (LQI)", ...proyectos del estado] sin duplicados. */
export function proyectosDisponibles(estado) {
  const resto = (estado?.donaciones ?? [])
    .map((d) => d.proyecto)
    .filter((p) => typeof p === 'string' && p.trim() !== '');
  return [...new Set([PROYECTO_LQI, ...resto])];
}

/** Siguiente id `CERT-AAAA-NNN` consecutivo al mayor existente en el ejercicio. */
export function siguienteIdDonacion(estado, ejercicio) {
  const maximo = (estado?.donaciones ?? []).reduce((m, d) => {
    const n = /^CERT-(\d{4})-(\d+)$/.exec(d.id ?? '');
    return n && Number(n[1]) === Number(ejercicio) ? Math.max(m, Number(n[2])) : m;
  }, 0);
  return `CERT-${ejercicio}-${String(maximo + 1).padStart(3, '0')}`;
}

/** Donación puntual con `ejercicio` = año de la fecha e `irrevocable: true`. */
export function construirDonacionPuntual(datos, estado) {
  const ejercicio = Number(String(datos.fecha).slice(0, 4));
  return {
    id: siguienteIdDonacion(estado, ejercicio),
    donanteId: datos.donanteId,
    ejercicio,
    fecha: datos.fecha,
    importe: parsearImporte(datos.importe),
    formaPago: datos.formaPago,
    proyecto: datos.proyecto,
    irrevocable: true,
  };
}

/** Suma `meses` a una fecha ISO ajustando el día al último del mes si hace falta. */
export function sumarMeses(fecha, meses) {
  const [a, m, d] = fecha.split('-').map(Number);
  const indice = a * 12 + (m - 1) + meses;
  const anio = Math.floor(indice / 12);
  const mes = (indice % 12) + 1;
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(anio, 4)}-${p(mes)}-${p(Math.min(d, ultimo))}`;
}

/** Fechas de las cuotas, espaciadas según la periodicidad desde la fecha inicial. */
export function fechasCuotas(fecha, periodicidad, cuotas) {
  const paso = MESES_POR_PERIODICIDAD[periodicidad];
  return Array.from({ length: cuotas }, (_, i) => sumarMeses(fecha, i * paso));
}

/**
 * Genera las donaciones de una donación periódica.
 * Devuelve `{ ok: true, donaciones }` o, si alguna cuota es posterior a `hoy`,
 * `{ ok: false, maxCuotas, error }` con el número máximo de cuotas permitido.
 * Los ids son consecutivos por ejercicio y no colisionan con los del `estado`.
 */
export function generarCuotas(
  { fecha, importe, periodicidad, cuotas, donanteId, formaPago, proyecto },
  estado = { donaciones: [] },
  hoy = new Date(),
) {
  const n = Number(cuotas);
  if (!Number.isInteger(n) || n < 1 || n > MAX_CUOTAS) {
    return { ok: false, error: MSG_CUOTAS, maxCuotas: 0 };
  }
  const limite = aISO(hoy);
  const fechas = fechasCuotas(fecha, periodicidad, MAX_CUOTAS);
  const maxCuotas = fechas.filter((f) => f <= limite).length;
  if (n > maxCuotas) {
    return {
      ok: false,
      maxCuotas,
      error: `Alguna cuota tendría fecha futura. El máximo de cuotas permitido es ${maxCuotas}`,
    };
  }
  let trabajo = { donaciones: [...(estado?.donaciones ?? [])] };
  const donaciones = [];
  for (const f of fechas.slice(0, n)) {
    const d = construirDonacionPuntual({ donanteId, fecha: f, importe, formaPago, proyecto }, trabajo);
    donaciones.push(d);
    trabajo = { donaciones: [...trabajo.donaciones, d] };
  }
  return { ok: true, donaciones };
}

/** Errores por campo del formulario de donación ({} si es válido). */
export function validarDonacion(datos, donantes, hoy = new Date()) {
  const errores = {};
  if (!donantes.some((d) => d.id === datos.donanteId)) errores.donanteId = 'Seleccione un donante';
  if (String(datos.fecha ?? '').trim() === '') errores.fecha = MSG_FECHA_VACIA;
  else if (!validarFechaNoFutura(datos.fecha, hoy)) errores.fecha = MSG_FECHA_FUTURA;
  if (!validarImporte(datos.importe)) errores.importe = MSG_IMPORTE;
  if (!FORMAS_PAGO.includes(datos.formaPago)) errores.formaPago = 'Seleccione una forma de pago';
  if (String(datos.proyecto ?? '').trim() === '') errores.proyecto = 'Seleccione un proyecto';
  if (datos.tipo === 'periodica') {
    if (!MESES_POR_PERIODICIDAD[datos.periodicidad]) errores.periodicidad = 'Seleccione la periodicidad';
    const n = Number(datos.cuotas);
    if (!Number.isInteger(n) || n < 1 || n > MAX_CUOTAS) errores.cuotas = MSG_CUOTAS;
  }
  return errores;
}

/** Histórico ordenado por fecha descendente (desempate por id descendente). */
export function ordenarHistorico(donaciones) {
  return [...donaciones].sort(
    (a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id),
  );
}

/** Filtra por donante; `null`, '' o 'todos' devuelven todas. */
export function filtrarHistorico(donaciones, donanteId) {
  const lista = ordenarHistorico(donaciones);
  return donanteId && donanteId !== 'todos' ? lista.filter((d) => d.donanteId === donanteId) : lista;
}

/** Número de donaciones y suma de importes (en céntimos) de una vista. */
export function resumenHistorico(vista) {
  return {
    cantidad: vista.length,
    totalCentimos: vista.reduce((s, d) => s + Math.round(Number(d.importe) * 100), 0),
  };
}
