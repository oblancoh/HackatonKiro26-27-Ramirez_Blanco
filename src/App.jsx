import { useState } from 'react';
import TabNav, { PESTANAS } from './components/TabNav.jsx';
import HighContrastToggle from './components/HighContrastToggle.jsx';
import LiveRegion from './components/LiveRegion.jsx';
import FooterLegal from './components/FooterLegal.jsx';
import EntidadPanel from './components/EntidadPanel.jsx';
import DonantesPanel from './components/DonantesPanel.jsx';
import DonacionesPanel from './components/DonacionesPanel.jsx';
import { useAppState } from './context/AppStateContext.jsx';

export const CLAVE_PESTANA = 'atrapavientos.pestana';

function pestanaInicial() {
  try {
    const guardada = localStorage.getItem(CLAVE_PESTANA);
    if (PESTANAS.some((p) => p.id === guardada)) return guardada;
  } catch {
    // Sin localStorage: se usa la primera pestaña.
  }
  return PESTANAS[0].id;
}

function contenidoPanel(p, donaciones) {
  if (p.id === 'entidad') return <EntidadPanel />;
  if (p.id === 'donantes') return <DonantesPanel donaciones={donaciones} />;
  if (p.id === 'donaciones') return <DonacionesPanel />;
  return <PanelProvisional titulo={p.titulo} />;
}

/** Contenido provisional de los paneles pendientes (tareas 4 y 5). */
function PanelProvisional({ titulo }) {
  const { donantes, donaciones } = useAppState();
  return (
    <>
      <h2>{titulo}</h2>
      <p>
        Datos cargados: {donantes.length} donantes y {donaciones.length} donaciones.
      </p>
    </>
  );
}

export default function App() {
  const [activa, setActiva] = useState(pestanaInicial);
  const { donaciones } = useAppState();

  function seleccionar(id) {
    setActiva(id);
    try {
      localStorage.setItem(CLAVE_PESTANA, id);
    } catch {
      // La pestaña activa es solo una preferencia.
    }
  }

  return (
    <>
      <a className="skip-link" href="#contenido-principal">
        Saltar al contenido principal
      </a>
      <div className="banner-demo" role="note">
        Entorno de demostración: todos los datos son sintéticos
      </div>
      <header className="cabecera">
        <h1>Gestión de donaciones · Asociación Cultural Atrapavientos</h1>
        <HighContrastToggle />
      </header>
      <TabNav activa={activa} onSeleccionar={seleccionar} />
      <main id="contenido-principal" tabIndex={-1}>
        {PESTANAS.map((p) => (
          <div
            key={p.id}
            role="tabpanel"
            id={`panel-${p.id}`}
            aria-labelledby={`tab-${p.id}`}
            hidden={p.id !== activa}
            className="panel"
          >
            {p.id === activa && contenidoPanel(p, donaciones)}
          </div>
        ))}
      </main>
      <FooterLegal />
      <LiveRegion />
    </>
  );
}
