/** Contenido del fichero de portabilidad: donante completo y todas sus donaciones. */
export function datosDonante(estado, id) {
  const donante = estado.donantes.find((d) => d.id === id);
  if (!donante) return null;
  return {
    donante,
    donaciones: estado.donaciones.filter((d) => d.donanteId === id),
  };
}

export function exportarDonanteJSON(estado, id) {
  const datos = datosDonante(estado, id);
  return datos === null ? null : JSON.stringify(datos, null, 2);
}

export const nombreFicheroDonante = (id) => `donante_${id}.json`;

export function descargarJSON(nombre, contenido) {
  const blob = new Blob([contenido], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}