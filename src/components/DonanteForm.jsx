import { useState } from 'react';
import { useAppState } from '../context/AppStateContext.jsx';
import { construirDonante, validarDonante } from '../utils/donantes.js';
import Campo from './Campo.jsx';

const INICIAL = {
  tipo: 'fisica',
  nombreRazonSocial: '',
  nif: '',
  domicilioFiscal: '',
  codigoProvincia: '',
  email: '',
  periodicidad: 'puntual',
};

export default function DonanteForm() {
  const { estado, acciones } = useAppState();
  const [datos, setDatos] = useState(INICIAL);
  const [consentimiento, setConsentimiento] = useState(false);
  const [errores, setErrores] = useState({});

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  function enviar(e) {
    e.preventDefault();
    const nuevos = validarDonante(datos, estado.donantes, consentimiento);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      acciones.anunciar(`Hay errores en el formulario: ${Object.values(nuevos).join('. ')}`);
      return;
    }
    const donante = construirDonante(datos, estado);
    acciones.crearDonante(donante);
    acciones.anunciar(`Donante ${donante.nombreRazonSocial} dado de alta con id ${donante.id}`);
    setDatos(INICIAL);
    setConsentimiento(false);
  }

  return (
    <form onSubmit={enviar} noValidate aria-labelledby="titulo-alta-donante">
      <h3 id="titulo-alta-donante">Alta de donante</h3>
      <Campo id="don-tipo" etiqueta="Tipo de persona">
        <select value={datos.tipo} onChange={cambiar('tipo')}>
          <option value="fisica">Física</option>
          <option value="juridica">Jurídica</option>
        </select>
      </Campo>
      <Campo id="don-nombre" etiqueta="Nombre o razón social" error={errores.nombreRazonSocial}>
        <input type="text" value={datos.nombreRazonSocial} onChange={cambiar('nombreRazonSocial')} />
      </Campo>
      <Campo id="don-nif" etiqueta="NIF" error={errores.nif}>
        <input type="text" value={datos.nif} onChange={cambiar('nif')} />
      </Campo>
      <Campo id="don-domicilio" etiqueta="Domicilio fiscal" error={errores.domicilioFiscal}>
        <input type="text" value={datos.domicilioFiscal} onChange={cambiar('domicilioFiscal')} />
      </Campo>
      <Campo
        id="don-provincia"
        etiqueta="Código de provincia"
        ayuda="Dos dígitos, de 01 a 52"
        error={errores.codigoProvincia}
      >
        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          value={datos.codigoProvincia}
          onChange={cambiar('codigoProvincia')}
        />
      </Campo>
      <Campo id="don-email" etiqueta="Correo electrónico">
        <input type="email" value={datos.email} onChange={cambiar('email')} />
      </Campo>
      <Campo id="don-periodicidad" etiqueta="Periodicidad">
        <select value={datos.periodicidad} onChange={cambiar('periodicidad')}>
          <option value="puntual">Puntual</option>
          <option value="mensual">Mensual</option>
          <option value="trimestral">Trimestral</option>
          <option value="anual">Anual</option>
        </select>
      </Campo>

      <fieldset className="rgpd">
        <legend>Protección de datos (información básica)</legend>
        <ul id="don-rgpd-info">
          <li>
            <strong>Responsable:</strong> Asociación Cultural Atrapavientos (Entorno Demo).
          </li>
          <li>
            <strong>Finalidad:</strong> gestionar donaciones y emitir certificados fiscales.
          </li>
          <li>
            <strong>Legitimación:</strong> consentimiento de la persona interesada.
          </li>
          <li>
            <strong>Destinatarios:</strong> Administración tributaria; no hay cesiones a terceros
            salvo obligación legal.
          </li>
          <li>
            <strong>Derechos:</strong> acceso, rectificación, supresión, oposición, limitación y
            portabilidad.
          </li>
        </ul>
        <p>
          Más información en la{' '}
          <a href="#politica-privacidad">Política de Privacidad</a>.
        </p>
        <div className="campo campo-check">
          <input
            id="don-consentimiento"
            type="checkbox"
            checked={consentimiento}
            onChange={(e) => setConsentimiento(e.target.checked)}
            aria-invalid={errores.consentimiento ? 'true' : undefined}
            aria-describedby={
              errores.consentimiento ? 'don-rgpd-info don-consentimiento-error' : 'don-rgpd-info'
            }
          />
          <label htmlFor="don-consentimiento">He leído y acepto la política de privacidad</label>
        </div>
        {errores.consentimiento && (
          <p id="don-consentimiento-error" className="error-campo">
            {errores.consentimiento}
          </p>
        )}
      </fieldset>

      <button type="submit" className="btn">
        Dar de alta
      </button>
    </form>
  );
}
