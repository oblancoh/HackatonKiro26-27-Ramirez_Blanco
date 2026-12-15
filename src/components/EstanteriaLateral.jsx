import { useEffect, useMemo, useRef, useState } from 'react';
import { enmascararNIF } from '../utils/nif.js';
import { aCentimos, formatearCentimos } from '../utils/formato.js';

export const EUROS_POR_LIBRO = 20;
export const MAX_LIBROS = 12;
const LIBROS_POR_BALDA = 4;
const BALDAS = MAX_LIBROS / LIBROS_POR_BALDA;
const clave = (donanteId) => `atrapavientos_estanteria_${donanteId}`;

// Colores con contraste >= 4.5:1 frente al texto blanco de los lomos.
export const EJEMPLARES = [
  { id: 'clasico', categoria: 'Clásico', titulo: 'El Principito', autor: 'Antoine de Saint-Exupéry', color: '#1e3a8a', inicial: 'C' },
  { id: 'novedad', categoria: 'Novedad 2025', titulo: 'El niño que perdió la guerra', autor: 'Julia Navarro', color: '#7f1d1d', inicial: 'N' },
  { id: 'autora', categoria: 'Autora de Zaragoza', titulo: 'El infinito en un junco', autor: 'Irene Vallejo', color: '#14532d', inicial: 'Z' },
];
const porId = new Map(EJEMPLARES.map((e) => [e.id, e]));

/** Libros desbloqueados: 1 por cada 20 € acumulados, con tope de 12 (cálculo en céntimos). */
export function librosDesbloqueados(totalCentimos) {
  return Math.min(MAX_LIBROS, Math.floor((Number(totalCentimos) || 0) / (EUROS_POR_LIBRO * 100)));
}

function leerSeleccion(donanteId) {
  if (!donanteId) return {};
  try {
    const crudo = JSON.parse(localStorage.getItem(clave(donanteId)) ?? '{}');
    const limpio = {};
    for (const [hueco, id] of Object.entries(crudo ?? {})) {
      const n = Number(hueco);
      if (Number.isInteger(n) && n >= 1 && n <= MAX_LIBROS && porId.has(id)) limpio[n] = id;
    }
    return limpio;
  } catch {
    return {};
  }
}

function guardarSeleccion(donanteId, seleccion) {
  try {
    localStorage.setItem(clave(donanteId), JSON.stringify(seleccion));
    return true;
  } catch {
    return false;
  }
}

const estilos = `
.est-root, .est-root * { box-sizing: border-box; }
.est-root { width: 100%; max-width: 100%; min-width: 0; padding: 1rem; color: var(--color-texto, #1c1917); background: var(--color-superficie, #fff); border: 2px solid var(--color-borde, #57534e); border-radius: 8px; overflow-wrap: anywhere; }
.est-root h3 { margin: 0 0 .75rem; }
.est-campo { display: flex; flex-direction: column; gap: .25rem; margin-bottom: .75rem; min-width: 0; }
.est-campo select { width: 100%; min-height: var(--area-minima, 44px); padding: .5rem; font: inherit; color: inherit; background: var(--color-superficie, #fff); border: 2px solid var(--color-borde, #57534e); border-radius: 6px; }
.est-resumen { margin: 0 0 .5rem; }
.est-barra { height: 1rem; border: 2px solid var(--color-borde, #57534e); border-radius: 999px; overflow: hidden; background: var(--color-superficie, #fff); }
.est-barra-relleno { height: 100%; background: var(--color-primario, #b91c1c); }
.est-insignia { display: inline-block; margin: .5rem 0; padding: .375rem .75rem; font-weight: 700; color: #422006; background: #fcd34d; border: 2px solid #78350f; border-radius: 999px; }
.est-estante { margin: 1rem 0 0; display: grid; gap: .75rem; }
.est-balda { list-style: none; margin: 0; padding: 0 .25rem; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .25rem; align-items: end; border-bottom: .625rem solid #78350f; }
.est-balda li { min-width: 0; }
.est-libro { width: 100%; height: 6.25rem; min-height: var(--area-minima, 44px); padding: .25rem .125rem; display: flex; flex-direction: column; align-items: center; justify-content: space-between; font: inherit; font-size: .8125rem; line-height: 1.1; border: 2px solid var(--color-borde, #57534e); border-bottom: none; border-radius: 4px 4px 0 0; cursor: pointer; }
.est-libro-bloqueado { color: #1c1917; background: #d6d3d1; border-style: dashed; cursor: default; }
.est-libro-libre { color: #fff; background: #92400e; }
.est-libro-elegido { color: #fff; }
.est-libro[aria-pressed='true'] { outline: 4px solid var(--color-foco, #1c1917); outline-offset: 1px; }
.est-libro-num { font-weight: 700; }
.est-selector { margin-top: 1rem; padding-top: .75rem; border-top: 1px solid var(--color-borde, #57534e); }
.est-ayuda { margin: .25rem 0 0; font-size: .875rem; }
.est-leyenda { list-style: none; margin: .75rem 0 0; padding: 0; display: grid; gap: .25rem; font-size: .875rem; }
.est-muestra { display: inline-block; width: 1rem; height: 1rem; margin-right: .375rem; vertical-align: -2px; border: 2px solid var(--color-borde, #57534e); }
[data-high-contrast="true"] .est-insignia { color: #000; background: #ffff00; border-color: #fff; }
[data-high-contrast="true"] .est-libro-bloqueado { color: #fff; background: #000; }
[data-high-contrast="true"] .est-libro-libre { background: #000; border-color: #ffff00; color: #ffff00; }
`;

/**
 * Props:
 * - donantes: [{ id, nombreRazonSocial, nif }]
 * - donaciones: [{ donanteId, importe (€) }]
 * - donanteActivoId: donante del perfil activo (opcional). Si no llega, se elige en un <select>.
 */
export default function EstanteriaLateral({ donantes = [], donaciones = [], donanteActivoId = null }) {
  const [elegidoId, setElegidoId] = useState('');
  const [hueco, setHueco] = useState(null);
  const [seleccion, setSeleccion] = useState({});
  const [aviso, setAviso] = useState('');
  const selectorRef = useRef(null);

  const donanteId = donanteActivoId ?? (elegidoId || null);
  const donante = donantes.find((d) => d.id === donanteId) ?? null;

  useEffect(() => {
    setSeleccion(leerSeleccion(donanteId));
    setHueco(null);
    setAviso('');
  }, [donanteId]);

  useEffect(() => {
    if (hueco !== null) selectorRef.current?.focus();
  }, [hueco]);

  const totalCentimos = useMemo(
    () =>
      donanteId
        ? donaciones
            .filter((d) => d.donanteId === donanteId)
            .reduce((acc, d) => acc + (aCentimos(d.importe) || 0), 0)
        : 0,
    [donaciones, donanteId],
  );

  const libros = librosDesbloqueados(totalCentimos);
  const completo = libros >= MAX_LIBROS;
  const faltanCentimos = completo ? 0 : (libros + 1) * EUROS_POR_LIBRO * 100 - totalCentimos;

  function elegirEjemplar(e) {
    const id = e.target.value;
    const siguiente = { ...seleccion };
    if (id) siguiente[hueco] = id;
    else delete siguiente[hueco];
    setSeleccion(siguiente);
    const guardado = guardarSeleccion(donanteId, siguiente);
    const ej = porId.get(id);
    setAviso(
      !guardado
        ? 'No se pudo guardar la selección en este navegador.'
        : ej
          ? `Hueco ${hueco}: ${ej.titulo} (${ej.categoria}) colocado.`
          : `Hueco ${hueco}: sin ejemplar.`,
    );
  }

  const huecos = Array.from({ length: MAX_LIBROS }, (_, i) => i + 1);
  const balda = (b) => huecos.slice(b * LIBROS_POR_BALDA, (b + 1) * LIBROS_POR_BALDA);

  return (
    <section className="est-root" aria-labelledby="est-titulo">
      <style>{estilos}</style>
      <h3 id="est-titulo">Estantería lectora</h3>

      {donanteActivoId == null && (
        <div className="est-campo">
          <label htmlFor="est-donante">Donante</label>
          <select id="est-donante" value={elegidoId} onChange={(e) => setElegidoId(e.target.value)}>
            <option value="">— Elige un donante —</option>
            {donantes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombreRazonSocial ?? d.nombre} ({enmascararNIF(d.nif)})
              </option>
            ))}
          </select>
        </div>
      )}

      {!donante ? (
        <p>Elige un donante para ver su estantería. Cada {EUROS_POR_LIBRO} € donados desbloquean un libro (máximo {MAX_LIBROS}).</p>
      ) : (
        <>
          <p className="est-resumen">
            <strong>{donante.nombreRazonSocial ?? donante.nombre}</strong>
            <br />
            Acumulado: {formatearCentimos(totalCentimos)}
          </p>
          <div
            className="est-barra"
            role="progressbar"
            aria-label="Libros desbloqueados"
            aria-valuemin={0}
            aria-valuemax={MAX_LIBROS}
            aria-valuenow={libros}
            aria-valuetext={`${libros} de ${MAX_LIBROS} libros`}
          >
            <div className="est-barra-relleno" style={{ width: `${(libros / MAX_LIBROS) * 100}%` }} />
          </div>
          <p className="est-resumen" style={{ marginTop: '.375rem' }}>
            {libros} / {MAX_LIBROS} libros
          </p>
          {completo ? (
            <p className="est-insignia">★ Mecenas Lector 12/12</p>
          ) : (
            <p className="est-resumen">
              Faltan {formatearCentimos(faltanCentimos)} para desbloquear el libro {libros + 1}.
            </p>
          )}

          <div className="est-estante">
            {Array.from({ length: BALDAS }, (_, b) => (
              <ul key={b} className="est-balda" aria-label={`Balda ${b + 1}`}>
                {balda(b).map((n) => {
                  const desbloqueado = n <= libros;
                  const ej = desbloqueado ? porId.get(seleccion[n]) : null;
                  const umbral = `${n * EUROS_POR_LIBRO} €`;
                  if (!desbloqueado) {
                    return (
                      <li key={n}>
                        <button
                          type="button"
                          className="est-libro est-libro-bloqueado"
                          aria-disabled="true"
                          aria-label={`Hueco ${n} bloqueado. Se desbloquea al acumular ${umbral}`}
                          onClick={(e) => e.preventDefault()}
                        >
                          <span className="est-libro-num" aria-hidden="true">{n}</span>
                          <span aria-hidden="true">{umbral}</span>
                        </button>
                      </li>
                    );
                  }
                  return (
                    <li key={n}>
                      <button
                        type="button"
                        className={`est-libro ${ej ? 'est-libro-elegido' : 'est-libro-libre'}`}
                        style={ej ? { background: ej.color } : undefined}
                        aria-pressed={hueco === n}
                        aria-label={
                          ej
                            ? `Hueco ${n}: ${ej.titulo}, ${ej.categoria}. Pulsa para cambiar el ejemplar`
                            : `Hueco ${n} desbloqueado, sin ejemplar. Pulsa para elegir uno`
                        }
                        onClick={() => setHueco(n)}
                      >
                        <span className="est-libro-num" aria-hidden="true">{n}</span>
                        <span aria-hidden="true">{ej ? ej.inicial : '+'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>

          <ul className="est-leyenda" aria-label="Leyenda de categorías">
            {EJEMPLARES.map((e) => (
              <li key={e.id}>
                <span className="est-muestra" style={{ background: e.color }} aria-hidden="true" />
                {e.inicial} · {e.categoria}
              </li>
            ))}
          </ul>

          {hueco !== null && hueco <= libros && (
            <div className="est-selector">
              <div className="est-campo" style={{ marginBottom: 0 }}>
                <label htmlFor="est-ejemplar">Ejemplar para el hueco {hueco}</label>
                <select
                  id="est-ejemplar"
                  ref={selectorRef}
                  value={seleccion[hueco] ?? ''}
                  onChange={elegirEjemplar}
                >
                  <option value="">— Sin ejemplar —</option>
                  {EJEMPLARES.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.categoria}: {e.titulo} ({e.autor})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <p className="est-ayuda" aria-live="polite">{aviso}</p>
        </>
      )}
    </section>
  );
}
