import semilla from '../data/datosSinteticos.js';

export const CLAVE = 'atrapavientos.estado';

const clonar = (obj) => JSON.parse(JSON.stringify(obj));

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Listas blancas de claves derivadas de la semilla.
export const ESQUEMA = {
  entidad: Object.keys(semilla.entidad),
  donante: Object.keys(semilla.donantes[0]),
  rgpd: Object.keys(semilla.donantes[0].rgpd),
  donacion: Object.keys(semilla.donaciones[0]),
};

function filtrar(obj, claves) {
  const salida = {};
  if (!esObjeto(obj)) return salida;
  for (const k of claves) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) salida[k] = obj[k];
  }
  return salida;
}

export function saneaEntidad(e) {
  return filtrar(e, ESQUEMA.entidad);
}

export function saneaDonante(d) {
  const limpio = filtrar(d, ESQUEMA.donante);
  if (Object.prototype.hasOwnProperty.call(limpio, 'rgpd')) {
    limpio.rgpd = filtrar(limpio.rgpd, ESQUEMA.rgpd);
  }
  return limpio;
}

export function saneaDonacion(d) {
  return filtrar(d, ESQUEMA.donacion);
}

export function esEstadoValido(obj) {
  return (
    esObjeto(obj) &&
    esObjeto(obj.entidad) &&
    Array.isArray(obj.donantes) &&
    Array.isArray(obj.donaciones)
  );
}

export function sanear(estado) {
  return {
    entidad: saneaEntidad(estado.entidad),
    donantes: estado.donantes.filter(esObjeto).map(saneaDonante),
    donaciones: estado.donaciones.filter(esObjeto).map(saneaDonacion),
  };
}

export function obtenerSemilla() {
  return clonar(semilla);
}

/** Persiste el Estado completo. Devuelve false si localStorage no está disponible. */
export function guardarEstado(estado) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

export function cargarEstado() {
  try {
    const bruto = localStorage.getItem(CLAVE);
    if (bruto !== null) {
      const parsed = JSON.parse(bruto);
      if (esEstadoValido(parsed)) return sanear(parsed);
    }
  } catch {
    // JSON corrupto o localStorage inaccesible: se reinicia con la semilla.
  }
  const inicial = obtenerSemilla();
  guardarEstado(inicial);
  return inicial;
}

export function reiniciarDemo() {
  const inicial = obtenerSemilla();
  guardarEstado(inicial);
  return inicial;
}

// ---- CRUD inmutable: cada operación devuelve un nuevo Estado ----

export const leerEntidad = (estado) => estado.entidad;
export const actualizarEntidad = (estado, patch) => ({
  ...estado,
  entidad: saneaEntidad({ ...estado.entidad, ...patch }),
});

export const listarDonantes = (estado) => estado.donantes;
export const obtenerDonante = (estado, id) => estado.donantes.find((d) => d.id === id);
export const crearDonante = (estado, datos) => ({
  ...estado,
  donantes: [...estado.donantes, saneaDonante(datos)],
});
export const actualizarDonante = (estado, id, patch) => ({
  ...estado,
  donantes: estado.donantes.map((d) =>
    d.id === id ? saneaDonante({ ...d, ...patch, id: d.id }) : d,
  ),
});
/** Elimina el donante y todas sus donaciones. */
export const eliminarDonante = (estado, id) => ({
  ...estado,
  donantes: estado.donantes.filter((d) => d.id !== id),
  donaciones: estado.donaciones.filter((d) => d.donanteId !== id),
});

export const listarDonaciones = (estado) => estado.donaciones;
export const obtenerDonacion = (estado, id) => estado.donaciones.find((d) => d.id === id);
export const crearDonacion = (estado, datos) => ({
  ...estado,
  donaciones: [...estado.donaciones, saneaDonacion(datos)],
});
export const actualizarDonacion = (estado, id, patch) => ({
  ...estado,
  donaciones: estado.donaciones.map((d) =>
    d.id === id ? saneaDonacion({ ...d, ...patch, id: d.id }) : d,
  ),
});
export const eliminarDonacion = (estado, id) => ({
  ...estado,
  donaciones: estado.donaciones.filter((d) => d.id !== id),
});
