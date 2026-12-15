import { useAppState } from '../context/AppStateContext.jsx';
import { enmascararNIF } from '../utils/nif.js';
import { useState } from 'react';
import DonanteForm from './DonanteForm.jsx';
import Modal from './Modal.jsx';
import EstanteriaLateral from './EstanteriaLateral.jsx';
import { descargarJSON, exportarDonanteJSON, nombreFicheroDonante } from '../utils/arco.js';

const fechaCorta = (iso) => {
  const f = new Date(iso);
  return Number.isNaN(f.getTime()) ? '' : f.toLocaleDateString('es-ES');
};

// Disposición de dos columnas en escritorio; en móvil la estantería queda debajo.
const estilosLayout = `
.dnt-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; align-items: start; }
.dnt-principal, .dnt-lateral { min-width: 0; }
@media (min-width: 1024px) {
  .dnt-layout { grid-template-columns: repeat(12, minmax(0, 1fr)); }
  .dnt-principal { grid-column: span 8; }
  .dnt-lateral { grid-column: span 4; position: sticky; top: 1rem; max-height: calc(100vh - 2rem); overflow-y: auto; }
}
`;

export default function DonantesPanel({ donaciones: donacionesProp }) {
  const { estado, donantes, donaciones: donacionesContexto, acciones } = useAppState();
  const donaciones = donacionesProp ?? donacionesContexto;
  const [aSuprimir, setASuprimir] = useState(null);

  function exportar(d) {
    descargarJSON(nombreFicheroDonante(d.id), exportarDonanteJSON(estado, d.id));
    acciones.anunciar(`Datos de ${d.nombreRazonSocial} exportados en ${nombreFicheroDonante(d.id)}`);
  }

  function confirmarSupresion() {
    const d = aSuprimir;
    acciones.eliminarDonante(d.id);
    setASuprimir(null);
    acciones.anunciar(`Donante ${d.nombreRazonSocial} y sus donaciones asociadas eliminados`);
  }
  return (
    <section aria-labelledby="titulo-donantes">
      <style>{estilosLayout}</style>
      <div className="dnt-layout">
      <div className="dnt-principal">
      <h2 id="titulo-donantes">Donantes</h2>
      <DonanteForm />
      <h3>Listado de donantes</h3>
      {donantes.length === 0 ? (
        <p>No hay donantes registrados.</p>
      ) : (
        <table className="tabla-responsive">
          <caption className="sr-only">Listado de donantes</caption>
          <thead>
            <tr>
              <th scope="col">Id</th>
              <th scope="col">Nombre o razón social</th>
              <th scope="col">NIF</th>
              <th scope="col">Tipo</th>
              <th scope="col">Provincia</th>
              <th scope="col">Periodicidad</th>
              <th scope="col">Consentimiento</th>
              <th scope="col">Versión de política</th>
              <th scope="col">Derechos ARCO</th>
            </tr>
          </thead>
          <tbody>
            {donantes.map((d) => (
              <tr key={d.id}>
                <td data-label="Id">{d.id}</td>
                <td data-label="Nombre o razón social">{d.nombreRazonSocial}</td>
                <td data-label="NIF">{enmascararNIF(d.nif)}</td>
                <td data-label="Tipo">{d.tipo === 'fisica' ? 'Física' : 'Jurídica'}</td>
                <td data-label="Provincia">{d.codigoProvincia}</td>
                <td data-label="Periodicidad">{d.periodicidad}</td>
                <td data-label="Consentimiento">
                  {d.rgpd?.fechaConsentimiento ? (
                    <time dateTime={d.rgpd.fechaConsentimiento}>
                      {fechaCorta(d.rgpd.fechaConsentimiento)}
                    </time>
                  ) : (
                    'Sin consentimiento'
                  )}
                </td>
                <td data-label="Versión de política">{d.rgpd?.versionPolitica ?? ''}</td>
                <td data-label="Derechos ARCO">
                  <button type="button" className="btn" aria-label={`Exportar datos (JSON) de ${d.nombreRazonSocial}`}
                    onClick={() => exportar(d)}
                  >
                    Exportar datos (JSON)
                  </button>{' '}
                  <button type="button" className="btn" aria-label={`Suprimir donante ${d.nombreRazonSocial}`}
                    onClick={() => setASuprimir(d)}
                  >
                    Suprimir donante
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      </div>
      <aside className="dnt-lateral" aria-label="Estantería de libros desbloqueados">
        <EstanteriaLateral donantes={donantes} donaciones={donaciones} />
      </aside>
      </div>
      {aSuprimir && (
        <Modal
          titulo="Suprimir donante"
          onCerrar={() => setASuprimir(null)}
          etiquetaCerrar="Cancelar"
          acciones={
            <button type="button" className="btn" onClick={confirmarSupresion}>
              Confirmar supresión
            </button>
          }
        >
          <p>
            Se eliminará a {aSuprimir.nombreRazonSocial} y sus{' '}
            {donaciones.filter((x) => x.donanteId === aSuprimir.id).length} donaciones asociadas.
          </p>
          <p>
            Atención: la normativa fiscal obliga a conservar los justificantes de donaciones. La
            supresión no se puede deshacer.
          </p>
        </Modal>
      )}
    </section>
  );
}
