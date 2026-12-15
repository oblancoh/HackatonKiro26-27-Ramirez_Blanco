// Utilidades del Modelo 182 (declaración informativa de donativos).
// Funciones puras: no leen ni escriben almacenamiento.

export const NIF_DECLARANTE = 'G99000001';
export const PROVINCIA = '50 Zaragoza';
export const CLAVE = 'A';
export const EJERCICIOS_182 = [2024, 2025, 2026];
export const MAX_LONGITUD_NOMBRE = 40;

export const CABECERA_CSV = [
  'Ejercicio',
  'NIF Declarante',
  'NIF Donante',
  'Nombre/Razón Social',
  'Provincia',
  'Importe Total Anual',
  'Recurrencia',
  'Clave',
];

/** Enmascara un NIF dejando visibles solo los 3 últimos caracteres. */
export function enmascararNif(nif) {
  const s = String(nif ?? '').trim();
  if (!s) return '';
  if (s.length <= 3) return '*'.repeat(s.length);
  return '*'.repeat(s.length - 3) + s.slice(-3);
}

export function anioDe(fecha) {
  const m = /^(\d{4})-/.exec(String(fecha ?? ''));
  if (m) return Number(m[1]);
  const d = new Date(fecha);
  return Number.isNaN(d.getTime()) ? null : d.getFullYear();
}

const aCentimos = (n) => Math.round((Number(n) || 0) * 100);

/** Totales anuales (en €) de un donante: { [año]: total }. */
export function totalesPorAnio(donaciones, donanteId) {
  const totales = {};
  for (const d of donaciones || []) {
    if (String(d.donanteId) !== String(donanteId)) continue;
    const anio = anioDe(d.fecha);
    const imp = Number(d.importe);
    if (anio === null || !Number.isFinite(imp) || imp <= 0) continue;
    totales[anio] = (aCentimos(totales[anio]) + aCentimos(imp)) / 100;
  }
  return totales;
}

/**
 * Recurrencia para un ejercicio: el donante donó en los dos ejercicios
 * anteriores a la misma entidad y el importe del último es igual o superior
 * al del primero (p. ej. 2026 => 2024 y 2025, con 2025 >= 2024).
 */
export function tieneRecurrencia(totales, ejercicio) {
  const a = Number(totales?.[ejercicio - 2]) || 0;
  const b = Number(totales?.[ejercicio - 1]) || 0;
  return a > 0 && b > 0 && aCentimos(b) >= aCentimos(a);
}

/** Filas del Modelo 182 agrupadas por ejercicio y donante. */
export function generarFilas182(donantes, donaciones, ejercicios = EJERCICIOS_182) {
  const filas = [];
  for (const ejercicio of ejercicios) {
    for (const donante of donantes || []) {
      const totales = totalesPorAnio(donaciones, donante.id);
      const importe = Number(totales[ejercicio]) || 0;
      if (importe <= 0) continue;
      filas.push({
        ejercicio,
        nifDeclarante: NIF_DECLARANTE,
        nifDonante: String(donante.nif ?? '').trim().toUpperCase(),
        nombre: String(donante.nombre ?? '').trim(),
        provincia: PROVINCIA,
        importe,
        recurrencia: tieneRecurrencia(totales, ejercicio),
        clave: CLAVE,
      });
    }
  }
  return filas.sort(
    (a, b) => a.ejercicio - b.ejercicio || a.nombre.localeCompare(b.nombre, 'es'),
  );
}

// ---------- Validación AEAT (comprobaciones básicas, no oficiales) ----------

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';

/** Devuelve 'ok' | 'formato' | 'control' (formato válido pero dígito/letra de control incorrecto). */
export function validarNif(nif) {
  const s = String(nif ?? '').trim().toUpperCase();
  if (/^\d{8}[A-Z]$/.test(s)) {
    return LETRAS_DNI[Number(s.slice(0, 8)) % 23] === s[8] ? 'ok' : 'control';
  }
  if (/^[XYZ]\d{7}[A-Z]$/.test(s)) {
    const n = Number(`${'XYZ'.indexOf(s[0])}${s.slice(1, 8)}`);
    return LETRAS_DNI[n % 23] === s[8] ? 'ok' : 'control';
  }
  if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(s)) {
    const d = s.slice(1, 8).split('').map(Number);
    const pares = d[1] + d[3] + d[5];
    const impares = [d[0], d[2], d[4], d[6]]
      .map((x) => x * 2)
      .reduce((acc, x) => acc + Math.floor(x / 10) + (x % 10), 0);
    const control = (10 - ((pares + impares) % 10)) % 10;
    const digito = String(control);
    const letra = 'JABCDEFGHI'[control];
    const soloLetra = 'PQRSNW'.includes(s[0]);
    const soloDigito = 'ABEH'.includes(s[0]);
    const valido = soloLetra
      ? s[8] === letra
      : soloDigito
        ? s[8] === digito
        : s[8] === digito || s[8] === letra;
    return valido ? 'ok' : 'control';
  }
  return 'formato';
}

/** Incidencias de una fila: { errores: string[], avisos: string[] }. */
export function validarFila(fila) {
  const errores = [];
  const avisos = [];
  const nif = validarNif(fila.nifDonante);
  if (!fila.nifDonante) errores.push('Falta el NIF del donante.');
  else if (nif === 'formato') errores.push('El NIF del donante tiene un formato no válido.');
  else if (nif === 'control') avisos.push('El dígito o letra de control del NIF del donante no coincide.');
  if (!fila.nombre) errores.push('Falta el nombre o razón social.');
  else if (fila.nombre.length > MAX_LONGITUD_NOMBRE) {
    avisos.push(`El nombre supera ${MAX_LONGITUD_NOMBRE} caracteres y se truncará en el fichero oficial.`);
  }
  if (!(Number(fila.importe) > 0)) errores.push('El importe debe ser mayor que 0.');
  return { errores, avisos };
}

/**
 * Semáforo global: 'rojo' (hay errores), 'ambar' (solo avisos),
 * 'verde' (sin incidencias) o 'gris' (sin filas).
 */
export function evaluarSemaforo(filas) {
  if (!filas || filas.length === 0) {
    return { nivel: 'gris', mensajes: ['No hay donaciones en los ejercicios seleccionados.'] };
  }
  const errores = [];
  const avisos = [];
  for (const f of filas) {
    const r = validarFila(f);
    const etiqueta = `${f.ejercicio} · ${f.nombre || 'Sin nombre'}`;
    r.errores.forEach((m) => errores.push(`${etiqueta}: ${m}`));
    r.avisos.forEach((m) => avisos.push(`${etiqueta}: ${m}`));
  }
  if (errores.length) return { nivel: 'rojo', mensajes: [...errores, ...avisos] };
  if (avisos.length) return { nivel: 'ambar', mensajes: avisos };
  return { nivel: 'verde', mensajes: ['Todas las filas superan las comprobaciones básicas.'] };
}

// ---------- CSV ----------

function celdaCsv(valor) {
  let s = String(valor ?? '');
  // Evita inyección de fórmulas al abrir el CSV en una hoja de cálculo.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const formatoImporteCsv = (n) => (Math.round((Number(n) || 0) * 100) / 100).toFixed(2).replace('.', ',');

/** CSV separado por ';', con BOM UTF-8 y NIF del donante completo. */
export function generarCsv(filas) {
  const lineas = [CABECERA_CSV, ...(filas || []).map((f) => [
    f.ejercicio,
    f.nifDeclarante,
    f.nifDonante,
    f.nombre,
    f.provincia,
    formatoImporteCsv(f.importe),
    f.recurrencia ? 'SÍ' : 'NO',
    f.clave,
  ])];
  return '\uFEFF' + lineas.map((l) => l.map(celdaCsv).join(';')).join('\r\n') + '\r\n';
}

/** Descarga el CSV en el navegador. */
export function descargarCsv(filas, nombreArchivo = 'modelo182.csv') {
  const blob = new Blob([generarCsv(filas)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
