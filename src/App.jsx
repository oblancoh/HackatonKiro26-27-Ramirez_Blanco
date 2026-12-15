import { useState } from 'react';
import TabNav, { PESTANAS } from './components/TabNav.jsx';
import HighContrastToggle from './components/HighContrastToggle.jsx';
import LiveRegion from './components/LiveRegion.jsx';
import FooterLegal from './components/FooterLegal.jsx';
import EntidadPanel from './components/EntidadPanel.jsx';
import DonantesPanel from './components/DonantesPanel.jsx';
import DonacionesPanel from './components/DonacionesPanel.jsx';
import CertificadoPrint from './components/CertificadoPrint.jsx';
import SimuladorIrpf from './components/SimuladorIrpf.jsx';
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

function contenidoPanel(p, contexto) {
  if (p.id === 'entidad') return <EntidadPanel />;
  if (p.id === 'donantes') return <DonantesPanel />;
  if (p.id === 'donaciones') return <DonacionesPanel />;
  if (p.id === 'certificados') {
    return (
      <CertificadoPrint
        entidad={contexto.entidad}
        donantes={contexto.donantes}
        donaciones={contexto.donaciones}
        acciones={contexto.acciones}
      />
    );
  }
  if (p.id === 'fiscal') {
    return (
      <SimuladorIrpf
        entidad={contexto.entidad}
        donantes={contexto.donantes}
        donaciones={contexto.donaciones}
        acciones={contexto.acciones}
      />
    );
  }
  return null;
}

export default function App() {
  const [activa, setActiva] = useState(pestanaInicial);
  const contexto = useAppState();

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
        <div className="brand-banderin">
          <svg
            className="brand-simbolo"
            viewBox="0 0 88 64"
            aria-hidden="true"
            focusable="false"
          >
            <polygon points="4,10 42,31 20,39" fill="#26687A" />
            <polygon points="22,6 42,31 50,11" fill="#85BFD0" />
            <polygon points="50,11 84,4 60,31" fill="#26687A" />
            <polygon points="42,31 84,4 65,46" fill="#85BFD0" />
            <polygon points="42,31 65,46 43,54" fill="#26687A" />
            <polygon points="43,54 28,62 34,39" fill="#85BFD0" />
          </svg>
          <div className="brand-texto">
            <h1>atrapavientos</h1>
            <p>Gestión de mecenazgo · Ley 49/2002</p>
          </div>
        </div>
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
            {p.id === activa && contenidoPanel(p, contexto)}
          </div>
        ))}
      </main>
      <FooterLegal />
      <LiveRegion />
    </>
  );
}
