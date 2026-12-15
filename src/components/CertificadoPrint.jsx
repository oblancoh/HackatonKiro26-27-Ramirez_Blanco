import { useEffect, useMemo, useState } from 'react';
import { useAppState } from '../context/AppStateContext.jsx';

const LUGAR_EXPEDICION = 'Zaragoza';
const FINES_POR_DEFECTO = 'el fomento de la lectura, las becas y los talleres de escritura creativa';
const VACIO = '—';

// Datos de la entidad tomados del contexto de la aplicación (Estado.entidad).
function datosEntidad(entidad) {
  const limpio = (v) => String(v ?? '').trim();
  return {
    nombre: limpio(entidad?.denominacion) || VACIO,
    nif: limpio(entidad?.nif) || VACIO,
    domicilio: limpio(entidad?.domicilioFiscal) || VACIO,
    // Se integra en mitad de frase: minúscula inicial y sin punto final.
    fines: limpio(entidad?.finesInteresGeneral).replace(/\.+$/, '').replace(/^./, (c) => c.toLowerCase()),
    representante: limpio(entidad?.representanteLegal),
    lugar: LUGAR_EXPEDICION,
  };
}

const formatoEuro = (n) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);

const formatoFechaLarga = (f) => {
  const d = f instanceof Date ? f : new Date(f);
  if (Number.isNaN(d.getTime())) return String(f ?? '');
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
};

const hoyISO = () => new Date().toISOString().slice(0, 10);

const estilos = `
.cp-root, .cp-root * { box-sizing: border-box; }
.cp-root { width: 100%; max-width: 100%; padding: 1rem; font-family: system-ui, sans-serif; overflow-wrap: anywhere; }
.cp-controles { display: grid; gap: .75rem; margin-bottom: 1rem; }
.cp-campo { display: flex; flex-direction: column; gap: .25rem; min-width: 0; }
.cp-campo select { width: 100%; min-height: 2.75rem; padding: .5rem; font: inherit; }
.cp-btn { min-height: 2.75rem; padding: .5rem 1rem; font: inherit; cursor: pointer; }
.cp-btn:disabled { cursor: not-allowed; }
.cp-btn:focus-visible, .cp-campo select:focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
.cp-aviso { margin: 0 0 1rem; }
.cp-documento { background: #fff; color: #000; border: 1px solid #999; padding: 1.25rem; font-family: Georgia, 'Times New Roman', serif; line-height: 1.5; }
.cp-documento h2 { text-align: center; margin: 0 0 1rem; font-size: 1.25rem; text-transform: uppercase; }
.cp-documento h3 { margin: 1rem 0 .25rem; font-size: 1rem; }
.cp-documento p { margin: .25rem 0; }
.cp-documento dl { margin: 0; display: grid; grid-template-columns: 1fr; gap: .125rem; }
.cp-documento dt { font-weight: 700; }
.cp-documento dd { margin: 0 0 .25rem; }
.cp-lugar-fecha { margin-top: 1.5rem; }
.cp-firma { margin-top: 2rem; }
.cp-firma-espacio { height: 4rem; border-bottom: 1px solid #000; max-width: 20rem; }
@media (min-width: 600px) {
  .cp-documento dl { grid-template-columns: 14rem 1fr; column-gap: .75rem; }
  .cp-documento dd { margin: 0; }
}
@media print {
  @page { size: A4; margin: 20mm; }
  body * { visibility: hidden !important; }
  .cp-documento, .cp-documento * { visibility: visible !important; }
  .cp-controles, .cp-aviso { display: none !important; }
  .cp-root { padding: 0; }
  .cp-documento { position: absolute; left: 0; top: 0; width: 100%; border: none; padding: 0; font-size: 12pt; }
  .cp-documento dl { grid-template-columns: 14rem 1fr; }
  .cp-firma { break-inside: avoid; }
}
`;

/**
 * Props:
 * - donacion: donación a certificar (opcional). Si llega, no se muestra el selector.
 * - donaciones: lista para el selector cuando no llega `donacion`.
 * - donantes: lista de donantes {id, nombre, nif, domicilio|domicilioFiscal}.
 * - donante: donante de la donación (opcional; tiene prioridad sobre la búsqueda en `donantes`).
 * - fechaExpedicion: fecha de expedición (ISO). Por defecto, hoy.
 */
export default function CertificadoPrint({
  donacion = null,
  donaciones = [],
  donantes = [],
  donante = null,
  fechaExpedicion,
}) {
  const { entidad } = useAppState();
  const ENTIDAD = useMemo(() => datosEntidad(entidad), [entidad]);
  const [seleccionId, setSeleccionId] = useState('');

  const donantePorId = useMemo(() => {
    const m = new Map();
    donantes.forEach((d) => m.set(String(d.id), d));
    return m;
  }, [donantes]);

  const clave = (d, i) => String(d.id ?? `${d.donanteId}|${d.fecha}|${d.importe}|${i}`);

  useEffect(() => {
    if (donacion) setSeleccionId('');
  }, [donacion]);

  const actual = useMemo(() => {
    if (donacion) return donacion;
    return donaciones.find((d, i) => clave(d, i) === seleccionId) ?? null;
  }, [donacion, donaciones, seleccionId]);

  const donanteActual = useMemo(() => {
    if (!actual) return null;
    return donante ?? donantePorId.get(String(actual.donanteId)) ?? null;
  }, [actual, donante, donantePorId]);

  const expedicion = fechaExpedicion || hoyISO();
  const domicilioDonante = donanteActual?.domicilioFiscal ?? donanteActual?.domicilio ?? '';
  const faltanDatos = actual && (!donanteActual || !donanteActual.nif || !domicilioDonante);

  return (
    <section className="cp-root" aria-labelledby="cp-titulo">
      <style>{estilos}</style>

      <div className="cp-controles">
        <h2 id="cp-titulo" style={{ margin: 0 }}>Certificado de donación</h2>

        {!donacion && (
          <div className="cp-campo">
            <label htmlFor="cp-donacion">Donación a certificar</label>
            <select
              id="cp-donacion"
              value={seleccionId}
              onChange={(e) => setSeleccionId(e.target.value)}
            >
              <option value="">— Selecciona una donación —</option>
              {donaciones.map((d, i) => {
                const dn = donantePorId.get(String(d.donanteId));
                return (
                  <option key={clave(d, i)} value={clave(d, i)}>
                    {formatoFechaLarga(d.fecha)} · {dn?.nombre ?? dn?.nombreRazonSocial ?? 'Donante desconocido'} · {formatoEuro(d.importe)}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <button
          type="button"
          className="cp-btn"
          onClick={() => window.print()}
          disabled={!actual}
        >
          Imprimir / Guardar PDF
        </button>
      </div>

      {!actual && (
        <p className="cp-aviso" role="status">
          Selecciona una donación para generar el certificado.
        </p>
      )}
      {faltanDatos && (
        <p className="cp-aviso" role="alert">
          Faltan datos del donante (NIF o domicilio fiscal). Complétalos antes de emitir el certificado oficial.
        </p>
      )}

      {actual && (
        <article className="cp-documento" aria-label="Certificado de donación">
          <h2>Certificado de donación</h2>
          <p>
            Certificado emitido a efectos de lo dispuesto en el artículo 24 de la Ley 49/2002,
            de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los
            incentivos fiscales al mecenazgo.
          </p>

          <h3>Entidad beneficiaria</h3>
          <dl>
            <dt>Denominación</dt>
            <dd>{ENTIDAD.nombre}</dd>
            <dt>NIF</dt>
            <dd>{ENTIDAD.nif}</dd>
            <dt>Domicilio</dt>
            <dd>{ENTIDAD.domicilio}</dd>
          </dl>
          <p>
            La entidad beneficiaria está incluida entre las entidades reguladas en el artículo 16
            de la Ley 49/2002, de 23 de diciembre (entidades beneficiarias del mecenazgo).
          </p>

          <h3>Donante</h3>
          <dl>
            <dt>Nombre / razón social</dt>
            <dd>{donanteActual?.nombre ?? '—'}</dd>
            <dt>NIF</dt>
            <dd>{donanteActual?.nif ?? '—'}</dd>
            <dt>Domicilio fiscal</dt>
            <dd>{domicilioDonante || '—'}</dd>
          </dl>

          <h3>Donación</h3>
          <dl>
            <dt>Fecha de la donación</dt>
            <dd>{formatoFechaLarga(actual.fecha)}</dd>
            <dt>Importe</dt>
            <dd>{formatoEuro(actual.importe)}</dd>
            <dt>Forma de pago</dt>
            <dd>{actual.formaPago}</dd>
            {actual.proyecto && (
              <>
                <dt>Proyecto</dt>
                <dd>{actual.proyecto}</dd>
              </>
            )}
            {actual.periodicidad && (
              <>
                <dt>Periodicidad</dt>
                <dd>{actual.periodicidad}</dd>
              </>
            )}
          </dl>

          <h3>Destino</h3>
          <p>
            La entidad destinará la donación al cumplimiento de sus fines estatutarios de interés
            general: {ENTIDAD.fines || FINES_POR_DEFECTO}.
          </p>

          <h3>Carácter de la donación</h3>
          <p>
            La presente donación tiene carácter irrevocable, sin perjuicio de lo dispuesto en las
            normas imperativas del derecho civil que regulan la revocación de las donaciones.
          </p>

          <p className="cp-lugar-fecha">
            En {ENTIDAD.lugar}, a {formatoFechaLarga(expedicion)}.
          </p>

          <div className="cp-firma">
            <p>Por {ENTIDAD.nombre} (NIF {ENTIDAD.nif})</p>
            <div className="cp-firma-espacio" aria-hidden="true" />
            {ENTIDAD.representante && <p>Fdo.: {ENTIDAD.representante}</p>}
            <p>Firma y sello</p>
          </div>
        </article>
      )}
    </section>
  );
}
