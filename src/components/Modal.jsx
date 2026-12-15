import { useEffect, useId, useRef } from 'react';

const FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal accesible: role="dialog", aria-modal, foco atrapado, cierre con Escape
 * y devolución del foco al control que lo abrió.
 */
export default function Modal({ titulo, onCerrar, children, acciones, etiquetaCerrar = 'Cerrar' }) {
  const idTitulo = useId();
  const caja = useRef(null);
  const encabezado = useRef(null);
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;

  useEffect(() => {
    const origen = document.activeElement;
    encabezado.current?.focus();
    return () => {
      if (origen && origen.isConnected) origen.focus();
      else document.getElementById('contenido-principal')?.focus();
    };
  }, []);

  function alPulsar(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      cerrar.current();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...caja.current.querySelectorAll(FOCUSABLES)];
    const todos = [encabezado.current, ...items];
    const primero = todos[0];
    const ultimo = todos[todos.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    } else if (!caja.current.contains(document.activeElement)) {
      e.preventDefault();
      primero.focus();
    }
  }

  return (
    <div className="modal-fondo">
      <div
        ref={caja}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        onKeyDown={alPulsar}
      >
        <h2 id={idTitulo} ref={encabezado} tabIndex={-1}>
          {titulo}
        </h2>
        <div className="modal-cuerpo">{children}</div>
        <div className="modal-acciones">
          {acciones}
          <button type="button" className="btn" onClick={() => cerrar.current()}>
            {etiquetaCerrar}
          </button>
        </div>
      </div>
    </div>
  );
}