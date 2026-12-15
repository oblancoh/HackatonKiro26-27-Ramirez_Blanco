# Implementation Plan

## Overview

Plan de implementación en 6 tareas para la aplicación de gestión de donaciones y certificados fiscales (Ley 49/2002) de la Asociación Cultural Atrapavientos (Entorno Demo). Cada tarea entrega una porción funcional verificable, construida con React + Vite y lógica pura probada con fast-check (mínimo 100 iteraciones por propiedad). Las propiedades P1–P32 del diseño se enlazan una a una con las tareas.

## Tasks

- [x] 1. Crear el proyecto base React + Vite accesible con almacenamiento en localStorage y navegación por pestañas
  - Inicializar el proyecto con Vite (React 18), configurar Vitest, fast-check (`numRuns: 100`), React Testing Library y jest-axe; fijar `base` para despliegue estático.
  - Establecer `index.html` con `lang="es"`, título y meta viewport; crear `src/main.jsx` y `src/data/datosSinteticos.js` importando la estructura exacta de `data/datos-sinteticos.json`.
  - Implementar `src/utils/storage.js`: `cargarEstado`, `guardarEstado`, `esEstadoValido`, `sanear`, `reiniciarDemo` y CRUD de `entidad`/`donantes`/`donaciones` persistiendo el Estado completo en cada operación.
  - Crear `src/context/AppStateContext.jsx` que exponga Estado, acciones CRUD con persistencia y un `anunciar()` para una región `aria-live` global.
  - Implementar `src/App.jsx` con el Banner_Demo, el enlace "Saltar al contenido principal", el `<h1>`, el `TabNav.jsx` (patrón WAI-ARIA tabs con flechas, Inicio/Fin y activación) para las 5 pestañas, y el `HighContrastToggle.jsx` con `aria-pressed` que fija/retira `data-high-contrast` en `<html>` y persiste la preferencia.
  - Crear `src/styles/tokens.css` (paleta `#faf8f5`/`#1c1917`/`#b91c1c`, bloque `[data-high-contrast="true"]`, `:focus-visible`, `prefers-reduced-motion`), `app.css` y `print.css`.
  - Escribir pruebas de propiedad de persistencia y navegación: P1, P2, P3, P4, P5.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.10, 4.1, 4.3, 4.4_

- [x] 2. Implementar la ficha de la entidad y la gestión de donantes con validación de NIF y consentimiento RGPD
  - Implementar `src/utils/nif.js`: `normalizarNIF`, `validarDNI`, `validarNIE`, `validarCIF`, `validarNIF` y `enmascararNIF`.
  - Construir `EntidadPanel.jsx` con los campos editables de la entidad, validación de obligatorios y de formato de NIF de persona jurídica, indicador de acogida a la Ley 49/2002 y confirmación por `aria-live`.
  - Construir `DonanteForm.jsx` y `DonantesPanel.jsx`: alta con validación de NIF, provincia y obligatorios, control de NIF duplicado, `id` consecutivo `DON-NNN`, casilla de consentimiento desmarcada por defecto con información básica y enlace a privacidad, y registro de `rgpd` (fecha ISO 8601 y versión).
  - Mostrar el listado de donantes con NIF enmascarado, fecha y versión de consentimiento, y errores de formulario accesibles (`aria-invalid`, `aria-describedby`, `aria-live`).
  - Escribir pruebas de propiedad: P6, P7, P8, P9, P10, P11, P12, P13, P14, P15, P16.
  - _Requirements: 3.8, 3.9, 3.11, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.12, 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 3. Implementar el registro de donaciones puntuales y periódicas con histórico filtrable
  - Implementar `src/utils/donaciones.js`: `proyectosDisponibles`, `siguienteIdDonacion`, `generarCuotas`, `validarImporte`, `validarFechaNoFutura`; y `src/utils/formato.js` para dinero `es-ES` y fechas `dd/mm/aaaa`.
  - Construir `DonacionForm.jsx`: selección de donante existente, fecha, importe, forma de pago, proyecto y tipo puntual/periódica; validación de importe y fecha; creación con `ejercicio` e `irrevocable: true`, `id` `CERT-AAAA-NNN`, generación de cuotas y actualización de la periodicidad del donante.
  - Construir `DonacionesPanel.jsx`: histórico ordenado por fecha descendente con NIF enmascarado, filtro por donante y "Todos", contador y suma de importes, y mensaje de vacío.
  - Escribir pruebas de propiedad: P17, P18, P19, P20, P21, P22, P23.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [ ] 4. Implementar el generador de certificados individual y anual imprimibles conforme a la Ley 49/2002
  - Implementar `src/utils/certificados.js`: `modeloCertificadoIndividual`, `modeloCertificadoAnual` y `ejerciciosConDonaciones`, incluyendo menciones a los artículos 16 y 24, fines de interés general, proyecto y carácter irrevocable.
  - Construir `CertificadoIndividual.jsx` y `CertificadoAnual.jsx` con todos los datos de identificación, importes, fechas y la tabla y total del ejercicio en el anual.
  - Construir `CertificadosPanel.jsx`: selección de donación o de donante+ejercicio, bloqueo cuando la entidad no está acogida, mensaje de ejercicio sin donaciones, y botón "Imprimir / Guardar PDF" que invoca `window.print()`.
  - Completar `print.css` (`@media print`): ocultar navegación, pie, formularios y botones; formato A4 negro sobre blanco; nota de documento de demostración.
  - Escribir pruebas de propiedad: P24, P25; y prueba de que el botón invoca `window.print`.
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 12.1, 12.2, 12.3, 12.4_

- [ ] 5. Implementar el simulador de deducción IRPF y la exportación CSV del Modelo 182
  - Implementar `src/utils/fiscal.js`: `totalesPorEjercicio`, `esRecurrente` (recurrencia a 3 años) y `calcularDeduccionIRPF` (80 % hasta 250 €, 40 % general, 45 % con recurrencia) con cálculo en céntimos y redondeo a 2 decimales.
  - Implementar `src/utils/modelo182.js`: `generarFilas182` (desglose 250 €, claves, naturaleza y recurrencia; jurídicas al 40/50 %), `filasACSV` (`;`, coma decimal, UTF-8 con BOM, entrecomillado), `parseCSV` y `descargarCSV`.
  - Construir el `FiscalPanel.jsx` con el Simulador IRPF: selección de donante físico y ejercicio, importe editable con recálculo y `aria-live`, desglose de tramos, total y coste neto, avisos para jurídicas, importe inválido y límite del 10 %.
  - Añadir al `FiscalPanel.jsx` la exportación del Modelo 182 por ejercicio con cabecera completa, descarga de `modelo182_<ejercicio>.csv` y mensaje cuando no hay donaciones.
  - Escribir pruebas de propiedad: P26, P27, P28, P29, P30.
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 13.10, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9_

- [ ] 6. Implementar el pie legal RGPD con modales, los derechos ARCO por donante y el ajuste responsive a 320px
  - Construir `Modal.jsx` accesible (`role="dialog"`, `aria-modal`, foco atrapado, cierre con Escape y devolución del foco) y reutilizarlo para confirmaciones.
  - Construir `FooterLegal.jsx` presente en todas las vistas con los modales de Aviso Legal y Política de Privacidad (textos orientativos; responsable, finalidad, base jurídica, conservación, destinatarios, derechos y versión de política).
  - Añadir el `Gestor_Derechos_ARCO` en el listado de donantes: botones con nombre accesible para "Exportar datos (JSON)" (descarga `donante_<id>.json` con el donante y sus donaciones) y "Suprimir donante" (modal de confirmación, eliminación de donante y donaciones asociadas, cancelación sin cambios y anuncio por `aria-live`).
  - Ajustar `app.css` para responsive desde 320 px sin scroll horizontal, tablas como tarjetas apiladas por debajo de 640 px y áreas de pulsación de 44×44 px.
  - Escribir pruebas de propiedad P31 y P32, pruebas de componente de modales y ARCO, y ejecutar las comprobaciones automáticas de accesibilidad (axe) sobre cada panel.
  - Redactar el README con instrucciones de arranque y la lista de comprobación de accesibilidad y responsive.
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_

## Notes

- Las tareas 2 y 3 pueden abordarse en paralelo tras completar la tarea 1 (base y almacenamiento).
- Las tareas 4, 5 y 6 dependen del modelo de datos y de los módulos de donantes/donaciones establecidos en las olas anteriores.
- Toda la lógica fiscal y de validación reside en `src/utils` como funciones puras para facilitar las pruebas de propiedad.
- Las comprobaciones de foco visible, zoom 200 %, 320 px y contraste se validan de forma manual según la lista del README; el resto por pruebas automáticas.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3"] },
    { "id": 2, "tasks": ["4", "5", "6"] }
  ]
}
```
