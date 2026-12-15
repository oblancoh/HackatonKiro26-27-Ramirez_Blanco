import { cloneElement } from 'react';

/**
 * Etiqueta + control + mensaje de error accesible.
 * El control recibe `id`, `aria-invalid` y `aria-describedby` (error y ayuda).
 */
export default function Campo({ id, etiqueta, error, ayuda, children }) {
  const ids = [ayuda ? `${id}-ayuda` : null, error ? `${id}-error` : null].filter(Boolean);
  const control = cloneElement(children, {
    id,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': ids.length ? ids.join(' ') : undefined,
  });
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {ayuda && (
        <p id={`${id}-ayuda`} className="ayuda">
          {ayuda}
        </p>
      )}
      {control}
      {error && (
        <p id={`${id}-error`} className="error-campo">
          {error}
        </p>
      )}
    </div>
  );
}
