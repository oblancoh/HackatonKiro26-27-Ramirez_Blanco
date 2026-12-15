import { useState } from 'react';
import Modal from './Modal.jsx';
import { VERSION_POLITICA } from '../utils/donantes.js';
import { useAppState } from '../context/AppStateContext.jsx';

const AVISO =
  'Texto orientativo. La entidad y todos los datos de esta aplicación son ficticios (Entorno Demo) y no constituyen asesoramiento jurídico.';

export default function FooterLegal() {
  const { entidad } = useAppState();
  const [abierto, setAbierto] = useState(null);
  const cerrar = () => setAbierto(null);
  const nombre = entidad?.denominacion || 'Asociación Cultural Atrapavientos';

  return (
    <footer className="pie-legal">
      <p>Entorno de demostración. Datos ficticios.</p>
      <button type="button" className="btn" onClick={() => setAbierto('aviso')}>
        Aviso Legal
      </button>{' '}
      <button type="button" className="btn" onClick={() => setAbierto('privacidad')}>
        Política de Privacidad
      </button>
      {abierto === 'aviso' && (
        <Modal titulo="Aviso Legal" onCerrar={cerrar}>
          <p>{AVISO}</p>
          <p>
            Titular del sitio: {nombre} (entidad ficticia). Esta aplicación es una demostración sin
            validez fiscal ni jurídica; los certificados generados no son documentos oficiales.
          </p>
        </Modal>
      )}
      {abierto === 'privacidad' && (
        <Modal titulo="Política de Privacidad" onCerrar={cerrar}>
          <p>{AVISO}</p>
          <dl>
            <dt>Responsable</dt>
            <dd>{nombre} (entidad ficticia).</dd>
            <dt>Finalidad</dt>
            <dd>Gestionar donaciones y emitir certificados fiscales de demostración.</dd>
            <dt>Base jurídica</dt>
            <dd>Consentimiento de la persona donante (art. 6.1.a RGPD).</dd>
            <dt>Plazo de conservación</dt>
            <dd>
              Los datos se guardan en el navegador hasta su supresión; en un entorno real, durante
              los plazos de conservación fiscal aplicables.
            </dd>
            <dt>Destinatarios</dt>
            <dd>Ninguno. Los datos no salen del navegador. En un entorno real, la Agencia Tributaria (Modelo 182).</dd>
            <dt>Derechos</dt>
            <dd>
              Acceso, rectificación, supresión, oposición, limitación y portabilidad. Puede ejercer
              acceso y portabilidad (exportar datos) y supresión desde el listado de donantes.
            </dd>
            <dt>Versión de la política</dt>
            <dd>{VERSION_POLITICA}</dd>
          </dl>
        </Modal>
      )}
    </footer>
  );
}