import { useState } from 'react';
import { useAppState } from '../context/AppStateContext.jsx';
import { validarEntidad } from '../utils/donantes.js';
import Campo from './Campo.jsx';

export default function EntidadPanel() {
  const { entidad, acciones } = useAppState();
  const [datos, setDatos] = useState(() => ({ ...entidad }));
  const [errores, setErrores] = useState({});
  const [confirmacion, setConfirmacion] = useState('');

  const cambiar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setDatos((d) => ({ ...d, [campo]: valor }));
    setConfirmacion('');
  };

  function guardar(e) {
    e.preventDefault();
    const nuevos = validarEntidad(datos);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      setConfirmacion('');
      acciones.anunciar(`Hay errores en el formulario: ${Object.values(nuevos).join('. ')}`);
      return;
    }
    acciones.actualizarEntidad({ ...datos, nif: datos.nif.trim().toUpperCase() });
    setConfirmacion('Datos de la entidad guardados correctamente');
    acciones.anunciar('Datos de la entidad guardados correctamente');
  }

  return (
    <section aria-labelledby="titulo-entidad">
      <h2 id="titulo-entidad">Entidad</h2>
      <p className={`indicador-ley ${datos.acogidaLey49_2002 ? 'si' : 'no'}`}>
        {datos.acogidaLey49_2002
          ? 'Entidad acogida al régimen fiscal de la Ley 49/2002'
          : 'Entidad no acogida al régimen fiscal de la Ley 49/2002'}
      </p>
      <form onSubmit={guardar} noValidate>
        <Campo id="ent-denominacion" etiqueta="Denominación" error={errores.denominacion}>
          <input type="text" value={datos.denominacion ?? ''} onChange={cambiar('denominacion')} />
        </Campo>
        <Campo id="ent-nif" etiqueta="NIF" error={errores.nif}>
          <input type="text" value={datos.nif ?? ''} onChange={cambiar('nif')} />
        </Campo>
        <Campo id="ent-domicilio" etiqueta="Domicilio fiscal" error={errores.domicilioFiscal}>
          <input
            type="text"
            value={datos.domicilioFiscal ?? ''}
            onChange={cambiar('domicilioFiscal')}
          />
        </Campo>
        <div className="campo campo-check">
          <input
            id="ent-acogida"
            type="checkbox"
            checked={Boolean(datos.acogidaLey49_2002)}
            onChange={cambiar('acogidaLey49_2002')}
          />
          <label htmlFor="ent-acogida">Acogida al régimen fiscal de la Ley 49/2002</label>
        </div>
        <Campo id="ent-articulo" etiqueta="Artículo de mecenazgo">
          <input
            type="text"
            value={datos.articuloMecenazgo ?? ''}
            onChange={cambiar('articuloMecenazgo')}
          />
        </Campo>
        <Campo id="ent-fines" etiqueta="Fines de interés general">
          <textarea
            rows={3}
            value={datos.finesInteresGeneral ?? ''}
            onChange={cambiar('finesInteresGeneral')}
          />
        </Campo>
        <Campo id="ent-representante" etiqueta="Representante legal">
          <input
            type="text"
            value={datos.representanteLegal ?? ''}
            onChange={cambiar('representanteLegal')}
          />
        </Campo>
        <button type="submit" className="btn">
          Guardar entidad
        </button>
        {confirmacion && <p className="confirmacion">{confirmacion}</p>}
      </form>
    </section>
  );
}
