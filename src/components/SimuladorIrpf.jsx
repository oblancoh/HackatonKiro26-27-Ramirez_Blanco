import { useMemo, useState } from 'react';
import {
  EJERCICIOS_182,
  descargarCsv,
  enmascararNif,
  evaluarSemaforo,
  generarFilas182,
  tieneRecurrencia,
  totalesPorAnio,
  validarFila,
} from '../utils/modelo182';

const EJERCICIO_SIMULACION = 2026;

// Costes orientativos para la equivalencia de impacto (valores de demostración).
const COSTE_TALLER = 120;
const COSTE_BECA = 300;

const TIPOS = { fisica: 'Persona física (IRPF)', juridica: 'Empresa / Persona jurídica (Impuesto de Sociedades)' };

const euro = (n) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);
const decimal = (n) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
const nombreDonante = (donante) => donante?.nombreRazonSocial ?? donante?.nombre ?? '';

function calcularIrpf(importe, recurrente) {
  const base = Math.min(importe, 250);
  const exceso = Math.max(importe - 250, 0);
  const tipoExceso = recurrente ? 0.45 : 0.4;
  const deduccion = base * 0.8 + exceso * tipoExceso;
  return { base, exceso, tipoExceso, deduccion, coste: importe - deduccion };
}

function calcularSociedades(importe, recurrente) {
  const tipo = recurrente ? 0.5 : 0.4;
  const deduccion = importe * tipo;
  return { tipo, deduccion, coste: importe - deduccion };
}

// Heurística: NIF que empieza por letra distinta de X/Y/Z/K/L/M => persona jurídica.
function tipoPorDefecto(donante) {
  if (donante?.tipo) {
    const t = String(donante.tipo).toLowerCase();
    if (/jur|empresa|sociedad/.test(t)) return 'juridica';
    if (/fis|f[ií]sica|persona/.test(t)) return 'fisica';
  }
  const primero = String(donante?.nif ?? '').trim().toUpperCase()[0];
  return primero && /[A-W]/.test(primero) && !/[KLM]/.test(primero) ? 'juridica' : 'fisica';
}

const estilos = `
.si-root, .si-root * { box-sizing: border-box; }
.si-root { width: 100%; max-width: 100%; padding: 1rem; font-family: system-ui, sans-serif; overflow-wrap: anywhere; }
.si-root h2, .si-root h3 { margin: 0 0 .75rem; }
.si-bloque { margin-bottom: 2rem; }
.si-form { display: grid; grid-template-columns: 1fr; gap: .75rem; margin-bottom: 1rem; }
.si-campo { display: flex; flex-direction: column; gap: .25rem; min-width: 0; }
.si-campo input[type="number"], .si-campo select { width: 100%; min-height: 2.75rem; padding: .5rem; font: inherit; }
.si-check { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; }
.si-check input { width: 1.25rem; height: 1.25rem; }
.si-btn { min-height: 2.75rem; padding: .5rem 1rem; font: inherit; cursor: pointer; }
.si-btn:disabled { cursor: not-allowed; }
.si-root :focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
.si-ayuda { font-size: .875rem; margin: 0; color: #444; }
.si-caja { border: 2px solid #0b57d0; background: #e8f0fe; border-radius: 6px; padding: 1rem; margin-bottom: 1rem; }
.si-caja h3 { margin-bottom: .5rem; }
.si-caja p { margin: .25rem 0; }
.si-resultado { border: 1px solid #ccc; border-radius: 6px; padding: 1rem; margin-bottom: 1rem; }
.si-resultado dl { margin: 0; display: grid; grid-template-columns: 1fr auto; gap: .25rem .75rem; }
.si-resultado dt { font-weight: 600; }
.si-resultado dd { margin: 0; text-align: right; }
.si-barra { display: flex; width: 100%; height: 2.5rem; border: 1px solid #555; border-radius: 4px; overflow: hidden; margin: .5rem 0; }
.si-barra-bolsillo { background: #5f6368; color: #fff; }
.si-barra-hacienda { background: #1e7e34; color: #fff; }
.si-barra span { display: flex; align-items: center; justify-content: center; font-size: .8rem; font-weight: 600; min-width: 0; overflow: hidden; white-space: nowrap; }
.si-leyenda { list-style: none; margin: 0; padding: 0; display: grid; gap: .25rem; }
.si-semaforo { display: flex; gap: .75rem; align-items: flex-start; border: 2px solid; border-radius: 6px; padding: .75rem; margin: 1rem 0; }
.si-semaforo-luz { flex: none; width: 1.5rem; height: 1.5rem; border-radius: 50%; border: 2px solid #222; }
.si-semaforo ul { margin: .25rem 0 0; padding-left: 1.25rem; }
.si-rojo { border-color: #b00020; background: #fdecea; } .si-rojo .si-semaforo-luz { background: #d32f2f; }
.si-ambar { border-color: #b26a00; background: #fff4e0; } .si-ambar .si-semaforo-luz { background: #f9a825; }
.si-verde { border-color: #1b5e20; background: #e8f5e9; } .si-verde .si-semaforo-luz { background: #2e7d32; }
.si-gris { border-color: #666; background: #f1f1f1; } .si-gris .si-semaforo-luz { background: #9e9e9e; }
.si-tabla { width: 100%; border-collapse: collapse; }
.si-tabla caption { text-align: left; font-weight: 600; margin-bottom: .5rem; }
.si-tabla thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.si-tabla tr { display: block; border: 1px solid #ccc; border-radius: 6px; padding: .5rem; margin-bottom: .75rem; }
.si-tabla td { display: grid; grid-template-columns: 9rem 1fr; gap: .5rem; padding: .125rem 0; }
.si-tabla td::before { content: attr(data-label); font-weight: 600; }
@media (min-width: 900px) {
  .si-form { grid-template-columns: 1fr 1fr; }
  .si-span { grid-column: 1 / -1; }
  .si-tabla thead { position: static; width: auto; height: auto; overflow: visible; clip: auto; }
  .si-tabla tr { display: table-row; border: none; padding: 0; margin: 0; }
  .si-tabla th, .si-tabla td { display: table-cell; padding: .5rem; border-bottom: 1px solid #ccc; text-align: left; vertical-align: top; }
  .si-tabla td::before { content: none; }
  .si-tabla td.si-num, .si-tabla th.si-num { text-align: right; }
}
`;

/**
 * Props:
 * - entidad: datos identificativos de la entidad declarante.
 * - donantes: [{ id, nombreRazonSocial|nombre, nif, tipo? }]
 * - donaciones: [{ donanteId, fecha, importe, ... }]
 * - acciones: acciones del contexto, usadas para anunciar la descarga.
 */
export default function SimuladorIrpf({
  entidad = null,
  donantes = [],
  donaciones = [],
  acciones,
}) {
  const [donanteId, setDonanteId] = useState('');
  const [ejercicio, setEjercicio] = useState(EJERCICIO_SIMULACION);
  const [importeTexto, setImporteTexto] = useState('');
  const [tipoElegido, setTipoElegido] = useState('');
  const [recurrenciaManual, setRecurrenciaManual] = useState(false);

  const donante = useMemo(
    () => donantes.find((d) => String(d.id) === donanteId) ?? null,
    [donantes, donanteId],
  );
  const totales = useMemo(
    () => (donante ? totalesPorAnio(donaciones, donante.id) : {}),
    [donante, donaciones],
  );

  const recurrenciaAuto = donante ? tieneRecurrencia(totales, ejercicio) : false;
  const recurrente = donante ? recurrenciaAuto : recurrenciaManual;

  const importeAuto = donante ? Number(totales[ejercicio]) || 0 : 0;
  const importe = importeTexto !== '' ? Number(String(importeTexto).replace(',', '.')) : importeAuto;
  const importeValido = Number.isFinite(importe) && importe > 0;

  const tipo = tipoElegido || (donante ? tipoPorDefecto(donante) : 'fisica');

  const resultado = useMemo(() => {
    if (!importeValido) return null;
    return tipo === 'fisica' ? calcularIrpf(importe, recurrente) : calcularSociedades(importe, recurrente);
  }, [importe, importeValido, tipo, recurrente]);

  const porcentajeHacienda = resultado ? Math.round((resultado.deduccion / importe) * 100) : 0;
  const porcentajeBolsillo = 100 - porcentajeHacienda;

  const filas182 = useMemo(() => {
    const filas = generarFilas182(
      donantes.map((d) => ({ ...d, nombre: nombreDonante(d) })),
      donaciones,
      EJERCICIOS_182,
    );
    if (!entidad?.nif) return filas;
    return filas.map((fila) => ({ ...fila, nifDeclarante: entidad.nif }));
  }, [entidad?.nif, donantes, donaciones]);
  const semaforo = useMemo(() => evaluarSemaforo(filas182), [filas182]);

  const etiquetaSemaforo = {
    verde: 'Validación AEAT: correcto',
    ambar: 'Validación AEAT: revisar avisos',
    rojo: 'Validación AEAT: hay errores que corregir',
    gris: 'Validación AEAT: sin datos',
  }[semaforo.nivel];

  const cambiarDonante = (e) => {
    setDonanteId(e.target.value);
    setImporteTexto('');
    setTipoElegido('');
  };
  const descargarModelo182 = () => {
    descargarCsv(filas182, 'modelo182.csv');
    acciones?.anunciar?.('Modelo 182 descargado en formato CSV');
  };

  return (
    <section className="si-root" aria-labelledby="si-titulo">
      <style>{estilos}</style>

      <div className="si-bloque">
        <h2 id="si-titulo">Simulador de deducción fiscal (IRPF / Sociedades)</h2>

        <form className="si-form" onSubmit={(e) => e.preventDefault()} aria-label="Datos de la simulación">
          <div className="si-campo si-span">
            <label htmlFor="si-donante">Donante</label>
            <select id="si-donante" value={donanteId} onChange={cambiarDonante}>
              <option value="">Introducir datos manualmente</option>
              {donantes.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {nombreDonante(d)} ({enmascararNif(d.nif)})
                </option>
              ))}
            </select>
          </div>

          <div className="si-campo">
            <label htmlFor="si-ejercicio">Ejercicio</label>
            <select
              id="si-ejercicio"
              value={ejercicio}
              onChange={(e) => setEjercicio(Number(e.target.value))}
            >
              <option value={EJERCICIO_SIMULACION}>{EJERCICIO_SIMULACION}</option>
            </select>
          </div>

          <div className="si-campo">
            <label htmlFor="si-tipo">Tipo de donante</label>
            <select id="si-tipo" value={tipo} onChange={(e) => setTipoElegido(e.target.value)}>
              <option value="fisica">{TIPOS.fisica}</option>
              <option value="juridica">{TIPOS.juridica}</option>
            </select>
          </div>

          <div className="si-campo">
            <label htmlFor="si-importe">Importe de la donación (€)</label>
            <input
              id="si-importe"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={importeTexto !== '' ? importeTexto : donante && importeAuto > 0 ? String(importeAuto) : ''}
              onChange={(e) => setImporteTexto(e.target.value)}
              aria-describedby="si-importe-ayuda"
              aria-invalid={importeTexto !== '' && !importeValido}
            />
            <p id="si-importe-ayuda" className="si-ayuda">
              {donante
                ? `Por defecto, total donado en ${ejercicio}. Puedes modificarlo.`
                : 'Introduce el importe que quieres simular.'}
            </p>
          </div>

          <div className="si-campo">
            {donante ? (
              <p role="status" style={{ margin: 0 }}>
                <strong>Recurrencia de 3 años:</strong>{' '}
                {recurrenciaAuto
                  ? `SÍ (${ejercicio - 2}: ${euro(totales[ejercicio - 2])}; ${ejercicio - 1}: ${euro(totales[ejercicio - 1])})`
                  : `NO (${ejercicio - 2}: ${euro(totales[ejercicio - 2] || 0)}; ${ejercicio - 1}: ${euro(totales[ejercicio - 1] || 0)})`}
              </p>
            ) : (
              <div className="si-check">
                <input
                  id="si-recurrencia"
                  type="checkbox"
                  checked={recurrenciaManual}
                  onChange={(e) => setRecurrenciaManual(e.target.checked)}
                />
                <label htmlFor="si-recurrencia">
                  Donaciones en {ejercicio - 2} y {ejercicio - 1}, cada año por importe igual o superior al anterior
                </label>
              </div>
            )}
          </div>
        </form>

        <aside className="si-caja" aria-labelledby="si-aragon-titulo">
          <h3 id="si-aragon-titulo">Aragón: sin deducción autonómica adicional</h3>
          <p>
            La entidad tiene su sede en Zaragoza (territorio de régimen común), por lo que se aplica
            la escala estatal de la Ley 49/2002.
          </p>
          <p>
            No se suma el tramo autonómico aragonés del 20 % (art. 110-6 del Texto Refundido de
            Tributos Cedidos de Aragón), reservado exclusivamente a fines ecológicos o de I+D+i.
          </p>
        </aside>

        {!resultado && (
          <p role="status">Indica un importe mayor que 0 para ver la simulación.</p>
        )}

        {resultado && (
          <div className="si-resultado" aria-live="polite">
            <h3>
              {tipo === 'fisica' ? 'Resultado IRPF' : 'Resultado Impuesto de Sociedades'} · ejercicio {ejercicio}
            </h3>
            <dl>
              <dt>Importe donado</dt>
              <dd>{euro(importe)}</dd>
              {tipo === 'fisica' ? (
                <>
                  <dt>80 % sobre los primeros 250 €</dt>
                  <dd>{euro(resultado.base * 0.8)}</dd>
                  <dt>{Math.round(resultado.tipoExceso * 100)} % sobre el exceso ({euro(resultado.exceso)})</dt>
                  <dd>{euro(resultado.exceso * resultado.tipoExceso)}</dd>
                </>
              ) : (
                <>
                  <dt>Deducción del {Math.round(resultado.tipo * 100)} % sobre {euro(importe)}</dt>
                  <dd>{euro(resultado.deduccion)}</dd>
                </>
              )}
              <dt>Deducción total (lo que te devuelve Hacienda)</dt>
              <dd>{euro(resultado.deduccion)}</dd>
              <dt>Coste real para ti</dt>
              <dd>{euro(resultado.coste)}</dd>
              <dt>Recurrencia aplicada</dt>
              <dd>{recurrente ? 'SÍ' : 'NO'}</dd>
            </dl>

            <div
              className="si-barra"
              role="img"
              aria-label={`Lo que aporta tu bolsillo: ${euro(resultado.coste)} (${porcentajeBolsillo} %). Lo que te devuelve Hacienda: ${euro(resultado.deduccion)} (${porcentajeHacienda} %).`}
            >
              <div className="si-barra-bolsillo" style={{ width: `${porcentajeBolsillo}%` }}>
                {porcentajeBolsillo >= 15 && <span>{porcentajeBolsillo} %</span>}
              </div>
              <div className="si-barra-hacienda" style={{ width: `${porcentajeHacienda}%` }}>
                {porcentajeHacienda >= 15 && <span>{porcentajeHacienda} %</span>}
              </div>
            </div>
            <ul className="si-leyenda">
              <li>
                <strong>■ Lo que aporta tu bolsillo:</strong> {euro(resultado.coste)} ({porcentajeBolsillo} %)
              </li>
              <li>
                <strong style={{ color: '#1e7e34' }}>■ Lo que te devuelve Hacienda:</strong>{' '}
                {euro(resultado.deduccion)} ({porcentajeHacienda} %)
              </li>
            </ul>

            <p style={{ marginTop: '1rem' }}>
              <strong>Impacto en Atrapavientos:</strong> tu donación de {euro(importe)} equivale a unos{' '}
              {decimal(importe / COSTE_TALLER)} talleres ({euro(COSTE_TALLER)} cada uno) o{' '}
              {decimal(importe / COSTE_BECA)} becas ({euro(COSTE_BECA)} cada una).
            </p>
            <p className="si-ayuda">
              Simulación orientativa. Los costes por taller y beca son valores de demostración. La base
              de deducción tiene un límite del 10 % de la base liquidable (IRPF) o de la base imponible (Sociedades).
            </p>
          </div>
        )}
      </div>

      <div className="si-bloque">
        <h2 id="si-182-titulo">Modelo 182 · Declaración informativa de donativos</h2>

        <div className={`si-semaforo si-${semaforo.nivel}`} role="status">
          <span className="si-semaforo-luz" aria-hidden="true" />
          <div>
            <strong>{etiquetaSemaforo}</strong>
            <ul>
              {semaforo.mensajes.slice(0, 8).map((m, i) => (
                <li key={i}>{m}</li>
              ))}
              {semaforo.mensajes.length > 8 && <li>… y {semaforo.mensajes.length - 8} incidencias más.</li>}
            </ul>
          </div>
        </div>

        <button
          type="button"
          className="si-btn"
          onClick={descargarModelo182}
          disabled={filas182.length === 0}
        >
          Descargar CSV Modelo 182
        </button>
        <p className="si-ayuda" style={{ margin: '.5rem 0 1rem' }}>
          El CSV usa «;» como separador, codificación UTF-8 con BOM y el NIF completo del donante.
        </p>

        {filas182.length === 0 ? (
          <p>No hay donaciones en {EJERCICIOS_182.join(', ')}.</p>
        ) : (
          <table className="si-tabla">
            <caption>Resumen por ejercicio y donante</caption>
            <thead>
              <tr>
                <th scope="col">Ejercicio</th>
                <th scope="col">NIF Declarante</th>
                <th scope="col">NIF Donante</th>
                <th scope="col">Nombre/Razón Social</th>
                <th scope="col">Provincia</th>
                <th scope="col" className="si-num">Importe Total Anual</th>
                <th scope="col">Recurrencia</th>
                <th scope="col">Clave</th>
              </tr>
            </thead>
            <tbody>
              {filas182.map((f) => {
                const r = validarFila(f);
                return (
                  <tr key={`${f.ejercicio}-${f.nifDonante}-${f.nombre}`}>
                    <td data-label="Ejercicio">{f.ejercicio}</td>
                    <td data-label="NIF Declarante">{f.nifDeclarante}</td>
                    <td data-label="NIF Donante">
                      {enmascararNif(f.nifDonante)}
                      {r.errores.length > 0 && <span> (revisar)</span>}
                    </td>
                    <td data-label="Nombre/Razón Social">{f.nombre}</td>
                    <td data-label="Provincia">{f.provincia}</td>
                    <td data-label="Importe Total Anual" className="si-num">{euro(f.importe)}</td>
                    <td data-label="Recurrencia">{f.recurrencia ? 'SÍ' : 'NO'}</td>
                    <td data-label="Clave">{f.clave}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
