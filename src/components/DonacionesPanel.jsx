import { useState } from 'react';
import { useAppState } from '../context/AppStateContext.jsx';
import { enmascararNIF } from '../utils/nif.js';
import { filtrarHistorico, resumenHistorico } from '../utils/donaciones.js';
import { formatearCentimos, formatearDinero, formatearFecha } from '../utils/formato.js';
import Campo from './Campo.jsx';
import DonacionForm from './DonacionForm.jsx';

export default function DonacionesPanel() {
  const { donantes, donaciones } = useAppState();
  const [filtro, setFiltro] = useState('todos');

  const vista = filtrarHistorico(donaciones, filtro);
  const { cantidad, totalCentimos } = resumenHistorico(vista);
  const donantePorId = new Map(donantes.map((d) => [d.id, d]));

  return (
    <section aria-labelledby="titulo-donaciones">
      <h2 id="titulo-donaciones">Donaciones</h2>
      <DonacionForm />
      <h3>Histórico de donaciones</h3>
      <Campo id="dnc-filtro" etiqueta="Filtrar por donante">
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todos">Todos</option>
          {donantes.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombreRazonSocial} ({d.id})
            </option>
          ))}
        </select>
      </Campo>
      <p aria-live="polite" data-testid="resumen-historico">
        {cantidad} {cantidad === 1 ? 'donación' : 'donaciones'} · Total:{' '}
        {formatearCentimos(totalCentimos)}
      </p>
      {vista.length === 0 ? (
        <p>No hay donaciones para el filtro seleccionado</p>
      ) : (
        <table className="tabla-responsive">
          <caption className="sr-only">Histórico de donaciones</caption>
          <thead>
            <tr>
              <th scope="col">Id</th>
              <th scope="col">Donante</th>
              <th scope="col">NIF</th>
              <th scope="col">Fecha</th>
              <th scope="col">Ejercicio</th>
              <th scope="col">Importe</th>
              <th scope="col">Forma de pago</th>
              <th scope="col">Proyecto</th>
            </tr>
          </thead>
          <tbody>
            {vista.map((d) => {
              const donante = donantePorId.get(d.donanteId);
              return (
                <tr key={d.id}>
                  <td data-label="Id">{d.id}</td>
                  <td data-label="Donante">{donante?.nombreRazonSocial ?? d.donanteId}</td>
                  <td data-label="NIF">{donante ? enmascararNIF(donante.nif) : ''}</td>
                  <td data-label="Fecha">
                    <time dateTime={d.fecha}>{formatearFecha(d.fecha)}</time>
                  </td>
                  <td data-label="Ejercicio">{d.ejercicio}</td>
                  <td data-label="Importe">{formatearDinero(d.importe)}</td>
                  <td data-label="Forma de pago">{d.formaPago}</td>
                  <td data-label="Proyecto">{d.proyecto}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
