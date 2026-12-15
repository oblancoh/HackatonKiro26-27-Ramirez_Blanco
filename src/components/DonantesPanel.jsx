import { useAppState } from '../context/AppStateContext.jsx';
import { enmascararNIF } from '../utils/nif.js';
import DonanteForm from './DonanteForm.jsx';

const fechaCorta = (iso) => {
  const f = new Date(iso);
  return Number.isNaN(f.getTime()) ? '' : f.toLocaleDateString('es-ES');
};

export default function DonantesPanel() {
  const { donantes } = useAppState();
  return (
    <section aria-labelledby="titulo-donantes">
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
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
