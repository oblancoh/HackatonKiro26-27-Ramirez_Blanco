import { useState } from 'react';
import { useAppState } from '../context/AppStateContext.jsx';
import {
  FORMAS_PAGO,
  MAX_CUOTAS,
  PROYECTO_LQI,
  construirDonacionPuntual,
  generarCuotas,
  hoyISO,
  proyectosDisponibles,
  validarDonacion,
} from '../utils/donaciones.js';
import Campo from './Campo.jsx';

const INICIAL = {
  donanteId: '',
  fecha: '',
  importe: '',
  formaPago: FORMAS_PAGO[0],
  proyecto: PROYECTO_LQI,
  tipo: 'puntual',
  periodicidad: 'mensual',
  cuotas: '2',
};

export default function DonacionForm() {
  const { estado, donantes, acciones } = useAppState();
  const [datos, setDatos] = useState(INICIAL);
  const [errores, setErrores] = useState({});

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));
  const periodica = datos.tipo === 'periodica';

  function enviar(e) {
    e.preventDefault();
    const hoy = hoyISO();
    const nuevos = validarDonacion(datos, donantes, hoy);
    let cuotas = null;
    if (Object.keys(nuevos).length === 0 && periodica) {
      cuotas = generarCuotas(
        { ...datos, cuotas: Number(datos.cuotas), importe: datos.importe },
        estado,
        hoy,
      );
      if (!cuotas.ok) nuevos.cuotas = cuotas.error;
    }
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      acciones.anunciar(`Hay errores en el formulario: ${Object.values(nuevos).join('. ')}`);
      return;
    }
    if (periodica) {
      cuotas.donaciones.forEach((d) => acciones.crearDonacion(d));
      acciones.actualizarDonante(datos.donanteId, { periodicidad: datos.periodicidad });
      acciones.anunciar(
        `Donación periódica registrada: ${cuotas.donaciones.length} cuotas desde ${cuotas.donaciones[0].id}`,
      );
    } else {
      const donacion = construirDonacionPuntual(datos, estado);
      acciones.crearDonacion(donacion);
      acciones.anunciar(`Donación ${donacion.id} registrada`);
    }
    setDatos((d) => ({ ...INICIAL, formaPago: d.formaPago, proyecto: d.proyecto }));
  }

  return (
    <form onSubmit={enviar} noValidate aria-labelledby="titulo-alta-donacion">
      <h3 id="titulo-alta-donacion">Registrar donación</h3>
      <Campo id="dnc-donante" etiqueta="Donante" error={errores.donanteId}>
        <select value={datos.donanteId} onChange={cambiar('donanteId')}>
          <option value="">Seleccione un donante</option>
          {donantes.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombreRazonSocial} ({d.id})
            </option>
          ))}
        </select>
      </Campo>
      <Campo id="dnc-fecha" etiqueta="Fecha" error={errores.fecha}>
        <input type="date" value={datos.fecha} max={hoyISO()} onChange={cambiar('fecha')} />
      </Campo>
      <Campo
        id="dnc-importe"
        etiqueta="Importe (€)"
        ayuda="Mayor que 0, con un máximo de 2 decimales"
        error={errores.importe}
      >
        <input
          type="text"
          inputMode="decimal"
          value={datos.importe}
          onChange={cambiar('importe')}
        />
      </Campo>
      <Campo id="dnc-forma-pago" etiqueta="Forma de pago" error={errores.formaPago}>
        <select value={datos.formaPago} onChange={cambiar('formaPago')}>
          {FORMAS_PAGO.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </Campo>
      <Campo id="dnc-proyecto" etiqueta="Proyecto" error={errores.proyecto}>
        <select value={datos.proyecto} onChange={cambiar('proyecto')}>
          {proyectosDisponibles(estado).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Campo>
      <Campo id="dnc-tipo" etiqueta="Tipo de donación">
        <select value={datos.tipo} onChange={cambiar('tipo')}>
          <option value="puntual">Puntual</option>
          <option value="periodica">Periódica</option>
        </select>
      </Campo>
      {periodica && (
        <>
          <Campo id="dnc-periodicidad" etiqueta="Periodicidad" error={errores.periodicidad}>
            <select value={datos.periodicidad} onChange={cambiar('periodicidad')}>
              <option value="mensual">Mensual</option>
              <option value="trimestral">Trimestral</option>
              <option value="anual">Anual</option>
            </select>
          </Campo>
          <Campo
            id="dnc-cuotas"
            etiqueta="Número de cuotas"
            ayuda={`Entre 1 y ${MAX_CUOTAS}`}
            error={errores.cuotas}
          >
            <input
              type="number"
              min="1"
              max={MAX_CUOTAS}
              step="1"
              value={datos.cuotas}
              onChange={cambiar('cuotas')}
            />
          </Campo>
        </>
      )}
      <button type="submit" className="btn">
        Registrar donación
      </button>
    </form>
  );
}
