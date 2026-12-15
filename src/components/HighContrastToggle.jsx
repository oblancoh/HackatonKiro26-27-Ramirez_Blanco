import { useEffect, useState } from 'react';

export const CLAVE_CONTRASTE = 'atrapavientos.altoContraste';

export function leerPreferenciaContraste() {
  try {
    return localStorage.getItem(CLAVE_CONTRASTE) === 'true';
  } catch {
    return false;
  }
}

export default function HighContrastToggle() {
  const [activo, setActivo] = useState(leerPreferenciaContraste);

  useEffect(() => {
    const html = document.documentElement;
    if (activo) html.setAttribute('data-high-contrast', 'true');
    else html.removeAttribute('data-high-contrast');
    try {
      localStorage.setItem(CLAVE_CONTRASTE, String(activo));
    } catch {
      // Sin persistencia disponible: la preferencia solo dura la sesión.
    }
  }, [activo]);

  return (
    <button
      type="button"
      className="btn"
      aria-pressed={activo}
      onClick={() => setActivo((v) => !v)}
    >
      Alto contraste
    </button>
  );
}
