import { useMemo, useState } from 'react';

const FORMAS_PAGO = ['Transferencia', 'Tarjeta', 'PayPal', 'Teaming 1€/mes'];
const PROYECTOS = [
  'Talleres hospitales infantiles',
  'Becas jóvenes en exclusión',
  'Fomento de la lectura',
];
const PERIODICIDADES = ['Puntual', 'Mensual', 'Anual'];

const hoy = () => new Date().toISOString().slice(0, 10);

const formularioInicial = () => ({
  donanteId: '',
  fecha: hoy(),
  importe: '',
  formaPago: FORMAS_PAGO[0],
  proyecto: PROYECTOS[0],
  periodicidad: PERIODICIDADES[0],
});

// Muestra solo los 3 últimos caracteres del NIF: ****123A
export function enmascararNif(nif) {
  const s = String(nif ?? '').trim();
  if (!s) return '';
  if (s.length <= 3) return '*'.repeat(s.length);
  return '*'.repeat(s.length - 3) + s.slice(-3);
}

const formatoEuro = (n) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);

const formatoFecha = (f) => {
  if (!f) return '';
  const d = new Date(f);
  return Number.isNaN(d.getTime()) ? String(f) : d.toLocaleDateString('es-ES');
};

const estilos = `
.dp-panel, .dp-panel * { box-sizing: border-box; }
.dp-panel { width: 100%; max-width: 100%; padding: 1rem; font-family: system-ui, sans-serif; overflow-wrap: anywhere; }
.dp-panel h2, .dp-panel h3 { margin: 0 0 .75rem; }
.dp-form { display: grid; grid-template-columns: 1fr; gap: .75rem; margin-bottom: 1.5rem; }
.dp-campo { display: flex; flex-direction: column; gap: .25rem; min-width: 0; }
.dp-campo input, .dp-campo select { width: 100%; min-height: 2.75rem; padding: .5rem; font: inherit; }
.dp-error { color: #b00020; font-size: .875rem; margin: 0; }
.dp-ok { color: #1b5e20; margin: 0; }
.dp-btn { min-height: 2.75rem; padding: .5rem 1rem; font: inherit; cursor: pointer; }
.dp-btn:focus-visible, .dp-campo input:focus-visible, .dp-campo select:focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
.dp-lista { list-style: none; margin: 0; padding: 0; display: grid; gap: .75rem; }
.dp-item { border: 1px solid #ccc; border-radius: 6px; padding: .75rem; display: grid; gap: .25rem; }
.dp-item dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: .125rem .5rem; }
.dp-item dt { font-weight: 600; }
.dp-item dd { margin: 0; }
@media (min-width: 600px) {
  .dp-form { grid-template-columns: 1fr 1fr; }
  .dp-span { grid-column: 1 / -1; }
}
`;

export default function DonacionesPanel({
  donantes = [],
  donaciones = [],
  onAddDonacion,
  onSelectCertificado,
}) {
  const [form, setForm] = useState(formularioInicial);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [filtroDonante, setFiltroDonante] = useState('');

  const donantePorId = useMemo(() => {
    const m = new Map();
    donantes.forEach((d) => m.set(String(d.id), d));
    return m;
  }, [donantes]);

  const donacionesFiltradas = useMemo(() => {
    const lista = filtroDonante
      ? donaciones.filter((d) => String(d.donanteId) === filtroDonante)
      : donaciones;
    return [...lista].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  }, [donaciones, filtroDonante]);

  const cambiar = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setMensaje('');
  };

  const validar = () => {
    const err = {};
    if (!form.donanteId || !donantePorId.has(form.donanteId)) err.donanteId = 'Selecciona un donante.';
    if (!form.fecha || Number.isNaN(new Date(form.fecha).getTime())) err.fecha = 'Indica una fecha válida.';
    const imp = Number(String(form.importe).replace(',', '.'));
    if (!form.importe || !Number.isFinite(imp) || imp <= 0) err.importe = 'El importe debe ser mayor que 0 €.';
    if (!FORMAS_PAGO.includes(form.formaPago)) err.formaPago = 'Selecciona una forma de pago.';
    if (!PROYECTOS.includes(form.proyecto)) err.proyecto = 'Selecciona un proyecto.';
    if (!PERIODICIDADES.includes(form.periodicidad)) err.periodicidad = 'Selecciona una periodicidad.';
    return { err, imp };
  };

  const enviar = (e) => {
    e.preventDefault();
    const { err, imp } = validar();
    setErrores(err);
    if (Object.keys(err).length > 0) {
      setMensaje('');
      return;
    }
    if (typeof onAddDonacion === 'function') {
      onAddDonacion({
        donanteId: donantePorId.get(form.donanteId).id,
        fecha: form.fecha,
        importe: Math.round(imp * 100) / 100,
        formaPago: form.formaPago,
        proyecto: form.proyecto,
        periodicidad: form.periodicidad,
      });
    }
    setForm(formularioInicial());
    setMensaje('Donación registrada correctamente.');
  };

  const campoError = (campo) => (errores[campo] ? `dp-err-${campo}` : undefined);

  const renderError = (campo) =>
    errores[campo] ? (
      <p id={`dp-err-${campo}`} className="dp-error" role="alert">
        {errores[campo]}
      </p>
    ) : null;

  const nombreDonante = (id) => donantePorId.get(String(id))?.nombre ?? 'Donante desconocido';
  const nifDonante = (id) => enmascararNif(donantePorId.get(String(id))?.nif);

  return (
    <section className="dp-panel" aria-labelledby="dp-titulo">
      <style>{estilos}</style>
      <h2 id="dp-titulo">Donaciones</h2>

      <form className="dp-form" onSubmit={enviar} noValidate aria-label="Registrar donación dineraria">
        <div className="dp-campo dp-span">
          <label htmlFor="dp-donante">Donante</label>
          <select
            id="dp-donante"
            name="donanteId"
            value={form.donanteId}
            onChange={cambiar}
            required
            aria-invalid={Boolean(errores.donanteId)}
            aria-describedby={campoError('donanteId')}
          >
            <option value="">— Selecciona un donante —</option>
            {donantes.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.nombre} ({enmascararNif(d.nif)})
              </option>
            ))}
          </select>
          {renderError('donanteId')}
        </div>

        <div className="dp-campo">
          <label htmlFor="dp-fecha">Fecha de la donación</label>
          <input
            id="dp-fecha"
            name="fecha"
            type="date"
            value={form.fecha}
            onChange={cambiar}
            required
            aria-invalid={Boolean(errores.fecha)}
            aria-describedby={campoError('fecha')}
          />
          {renderError('fecha')}
        </div>

        <div className="dp-campo">
          <label htmlFor="dp-importe">Importe (€)</label>
          <input
            id="dp-importe"
            name="importe"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={form.importe}
            onChange={cambiar}
            required
            aria-invalid={Boolean(errores.importe)}
            aria-describedby={campoError('importe')}
          />
          {renderError('importe')}
        </div>

        <div className="dp-campo">
          <label htmlFor="dp-forma-pago">Forma de pago</label>
          <select
            id="dp-forma-pago"
            name="formaPago"
            value={form.formaPago}
            onChange={cambiar}
            required
            aria-invalid={Boolean(errores.formaPago)}
            aria-describedby={campoError('formaPago')}
          >
            {FORMAS_PAGO.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          {renderError('formaPago')}
        </div>

        <div className="dp-campo">
          <label htmlFor="dp-proyecto">Proyecto</label>
          <select
            id="dp-proyecto"
            name="proyecto"
            value={form.proyecto}
            onChange={cambiar}
            required
            aria-invalid={Boolean(errores.proyecto)}
            aria-describedby={campoError('proyecto')}
          >
            {PROYECTOS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {renderError('proyecto')}
        </div>

        <div className="dp-campo">
          <label htmlFor="dp-periodicidad">Periodicidad</label>
          <select
            id="dp-periodicidad"
            name="periodicidad"
            value={form.periodicidad}
            onChange={cambiar}
            required
            aria-invalid={Boolean(errores.periodicidad)}
            aria-describedby={campoError('periodicidad')}
          >
            {PERIODICIDADES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {renderError('periodicidad')}
        </div>

        <div className="dp-campo dp-span">
          <button type="submit" className="dp-btn">Registrar donación</button>
          <p className="dp-ok" role="status">{mensaje}</p>
        </div>
      </form>

      <h3 id="dp-historico">Histórico de donaciones</h3>
      <div className="dp-campo" style={{ marginBottom: '1rem' }}>
        <label htmlFor="dp-filtro">Filtrar por donante</label>
        <select
          id="dp-filtro"
          value={filtroDonante}
          onChange={(e) => setFiltroDonante(e.target.value)}
        >
          <option value="">Todos los donantes</option>
          {donantes.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.nombre} ({enmascararNif(d.nif)})
            </option>
          ))}
        </select>
      </div>

      <p role="status" aria-live="polite">
        {donacionesFiltradas.length} {donacionesFiltradas.length === 1 ? 'donación' : 'donaciones'}
      </p>

      {donacionesFiltradas.length === 0 ? (
        <p>No hay donaciones que mostrar.</p>
      ) : (
        <ul className="dp-lista" aria-labelledby="dp-historico">
          {donacionesFiltradas.map((d, i) => (
            <li className="dp-item" key={d.id ?? `${d.donanteId}-${d.fecha}-${i}`}>
              <dl>
                <dt>Donante</dt>
                <dd>{nombreDonante(d.donanteId)} ({nifDonante(d.donanteId)})</dd>
                <dt>Fecha</dt>
                <dd>{formatoFecha(d.fecha)}</dd>
                <dt>Importe</dt>
                <dd>{formatoEuro(d.importe)}</dd>
                <dt>Pago</dt>
                <dd>{d.formaPago}</dd>
                <dt>Proyecto</dt>
                <dd>{d.proyecto}</dd>
                <dt>Periodicidad</dt>
                <dd>{d.periodicidad}</dd>
              </dl>
              <button
                type="button"
                className="dp-btn"
                onClick={() => onSelectCertificado && onSelectCertificado(d)}
                aria-label={`Ver Certificado de ${nombreDonante(d.donanteId)}, ${formatoEuro(d.importe)}, ${formatoFecha(d.fecha)}`}
              >
                Ver Certificado
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
