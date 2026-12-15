import { useAppState } from '../context/AppStateContext.jsx';

/** Región aria-live global para anuncios de confirmaciones y errores. */
export default function LiveRegion() {
  const { mensaje } = useAppState();
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {mensaje}
    </div>
  );
}
