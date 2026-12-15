import { useRef } from 'react';

export const PESTANAS = [
  { id: 'entidad', titulo: 'Entidad' },
  { id: 'donantes', titulo: 'Donantes' },
  { id: 'donaciones', titulo: 'Donaciones' },
  { id: 'certificados', titulo: 'Certificados' },
  { id: 'fiscal', titulo: 'Simulador IRPF y Modelo 182' },
];

/** Índice destino según la tecla pulsada (navegación circular). */
export function indiceDestino(tecla, i, total = PESTANAS.length) {
  switch (tecla) {
    case 'ArrowRight':
      return (i + 1) % total;
    case 'ArrowLeft':
      return (i + total - 1) % total;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return null;
  }
}

/** Patrón WAI-ARIA tabs con activación manual (Intro/Espacio/clic). */
export default function TabNav({ activa, onSeleccionar }) {
  const refs = useRef([]);

  function onKeyDown(e, i) {
    const destino = indiceDestino(e.key, i);
    if (destino === null) return;
    e.preventDefault();
    refs.current[destino]?.focus();
  }

  return (
    <div role="tablist" aria-label="Secciones de la aplicación" className="tablist">
      {PESTANAS.map((p, i) => {
        const seleccionada = p.id === activa;
        return (
          <button
            key={p.id}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="tab"
            id={`tab-${p.id}`}
            className="tab"
            aria-selected={seleccionada}
            aria-controls={`panel-${p.id}`}
            tabIndex={seleccionada ? 0 : -1}
            onClick={() => onSeleccionar(p.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {p.titulo}
          </button>
        );
      })}
    </div>
  );
}
