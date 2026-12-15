const formatoEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});

export function calcularImpacto(donaciones = []) {
  const total = donaciones.reduce((suma, donacion) => suma + (Number(donacion.importe) || 0), 0);
  const donantesActivos = new Set(
    donaciones.map((donacion) => donacion.donanteId).filter(Boolean),
  ).size;
  const totalesPorProyecto = donaciones.reduce((totales, donacion) => {
    const proyecto = String(donacion.proyecto ?? '').trim();
    if (proyecto) totales.set(proyecto, (totales.get(proyecto) ?? 0) + (Number(donacion.importe) || 0));
    return totales;
  }, new Map());
  const proyectoDestacado = [...totalesPorProyecto.entries()].sort(
    ([nombreA, totalA], [nombreB, totalB]) => totalB - totalA || nombreA.localeCompare(nombreB, 'es'),
  )[0]?.[0] ?? 'Sin datos';

  return {
    total,
    donantesActivos,
    donacionesRegistradas: donaciones.length,
    proyectoDestacado,
  };
}

function IconoKpi({ tipo }) {
  const trazos = {
    recaudacion: (
      <>
        <path d="M8 7h8M8 12h6M12 3v18" />
        <path d="M17 5.5A7.5 7.5 0 1 0 17 18.5" />
      </>
    ),
    donantes: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3.5 20c.5-4 2.5-6 5.5-6s5 2 5.5 6M14 15c3.5-.8 6 .9 6.5 4.5" />
      </>
    ),
    donaciones: (
      <>
        <path d="M4 9h16v11H4zM3 6h18v4H3zM12 6v14" />
        <path d="M12 6c-3.5 0-5-1-5-2.5C7 2 9.5 2 12 6Zm0 0c3.5 0 5-1 5-2.5C17 2 14.5 2 12 6Z" />
      </>
    ),
    proyecto: (
      <>
        <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />
      </>
    ),
  };

  return (
    <span className="kpi-icono" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        {trazos[tipo]}
      </svg>
    </span>
  );
}

export default function ImpactDashboard({ donaciones = [] }) {
  const impacto = calcularImpacto(donaciones);
  const indicadores = [
    {
      tipo: 'recaudacion',
      etiqueta: 'Recaudación total',
      valor: formatoEuro.format(impacto.total),
    },
    {
      tipo: 'donantes',
      etiqueta: 'Donantes activos',
      valor: String(impacto.donantesActivos),
    },
    {
      tipo: 'donaciones',
      etiqueta: 'Donaciones registradas',
      valor: String(impacto.donacionesRegistradas),
    },
    {
      tipo: 'proyecto',
      etiqueta: 'Proyecto destacado',
      valor: impacto.proyectoDestacado,
    },
  ];

  return (
    <section className="impacto" aria-labelledby="titulo-impacto">
      <div className="impacto-encabezado">
        <p className="impacto-antetitulo">Impacto cultural</p>
        <h3 id="titulo-impacto">Cuadro de mando de impacto</h3>
      </div>
      <ul className="kpi-grid">
        {indicadores.map((indicador) => (
          <li className="kpi-card" key={indicador.tipo}>
            <IconoKpi tipo={indicador.tipo} />
            <div>
              <p className="kpi-etiqueta">{indicador.etiqueta}</p>
              <p className={`kpi-valor${indicador.tipo === 'proyecto' ? ' kpi-valor-proyecto' : ''}`}>
                {indicador.valor}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
