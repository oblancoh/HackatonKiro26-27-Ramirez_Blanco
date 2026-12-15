import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import * as storage from '../utils/storage.js';

const AppStateContext = createContext(null);

export function AppStateProvider({ children, estadoInicial }) {
  const [estado, setEstado] = useState(() => estadoInicial ?? storage.cargarEstado());
  const [mensaje, setMensaje] = useState('');
  const ref = useRef(estado);
  const contador = useRef(0);

  const anunciar = useCallback((texto) => {
    // Alternar un carácter invisible fuerza el re-anuncio de mensajes repetidos.
    contador.current += 1;
    setMensaje(contador.current % 2 === 0 ? `${texto}\u00A0` : texto);
  }, []);

  // Aplica una mutación pura, persiste el Estado completo en la misma operación y lo publica.
  const aplicar = useCallback(
    (fn, ...args) => {
      const siguiente = fn(ref.current, ...args);
      ref.current = siguiente;
      if (!storage.guardarEstado(siguiente)) {
        anunciar('No se pudieron guardar los cambios en este navegador');
      }
      setEstado(siguiente);
      return siguiente;
    },
    [anunciar],
  );

  const acciones = useMemo(
    () => ({
      actualizarEntidad: (patch) => aplicar(storage.actualizarEntidad, patch),
      crearDonante: (datos) => aplicar(storage.crearDonante, datos),
      actualizarDonante: (id, patch) => aplicar(storage.actualizarDonante, id, patch),
      eliminarDonante: (id) => aplicar(storage.eliminarDonante, id),
      crearDonacion: (datos) => aplicar(storage.crearDonacion, datos),
      actualizarDonacion: (id, patch) => aplicar(storage.actualizarDonacion, id, patch),
      eliminarDonacion: (id) => aplicar(storage.eliminarDonacion, id),
      reiniciarDemo: () => {
        const inicial = storage.reiniciarDemo();
        ref.current = inicial;
        setEstado(inicial);
        return inicial;
      },
      anunciar,
    }),
    [aplicar, anunciar],
  );

  const valor = useMemo(
    () => ({
      estado,
      entidad: estado.entidad,
      donantes: estado.donantes,
      donaciones: estado.donaciones,
      mensaje,
      acciones,
      anunciar,
    }),
    [estado, mensaje, acciones, anunciar],
  );

  return <AppStateContext.Provider value={valor}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState debe usarse dentro de AppStateProvider');
  return ctx;
}
