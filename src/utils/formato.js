/**
 * Formato de presentación es-ES. Los cálculos se hacen en céntimos enteros;
 * aquí solo se formatea (siempre con separador de millares, p. ej. "1.250,00 €").
 */

/** Convierte un importe en euros a céntimos enteros. */
export const aCentimos = (euros) => Math.round(Number(euros) * 100);

/** Formatea céntimos como "1.250,00 €" (espacio no separable antes del símbolo). */
export function formatearCentimos(centimos) {
  const c = Math.round(Number(centimos) || 0);
  const signo = c < 0 ? '-' : '';
  const abs = Math.abs(c);
  const enteros = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimales = String(abs % 100).padStart(2, '0');
  return `${signo}${enteros},${decimales}\u00A0€`;
}

/** Formatea un importe en euros como "1.250,00 €". */
export const formatearDinero = (euros) => formatearCentimos(aCentimos(euros));

/** "AAAA-MM-DD" -> "dd/mm/aaaa" (sin pasar por Date, para evitar desfases horarios). */
export function formatearFecha(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}
