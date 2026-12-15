# Design Document

## Overview

AplicaciÃ³n web de pÃ¡gina Ãºnica (SPA) construida con **React 18 + Vite**, Ã­ntegramente en espaÃ±ol y 100 % frontend estÃ¡tico. No hay backend: el estado completo (`entidad`, `donantes`, `donaciones`) vive en memoria durante la sesiÃ³n y se persiste en `localStorage`, inicializÃ¡ndose desde una copia embebida de `data/datos-sinteticos.json`. La interfaz se organiza en 5 pestaÃ±as accesibles, cumple WCAG 2.1 AA, ofrece un modo de alto contraste, es responsive desde 320 px, genera certificados fiscales imprimibles conforme a la Ley 49/2002, simula la deducciÃ³n del IRPF, exporta el Modelo 182 en CSV e implementa medidas de RGPD (consentimiento, enmascarado de NIF, textos legales y derechos ARCO).

### Decisiones clave

- **Sin router ni estado global pesado.** Una navegaciÃ³n por pestaÃ±as con estado local (`useState`) y un contexto ligero (`AppStateContext`) para compartir el Estado y las operaciones CRUD evita dependencias innecesarias (YAGNI). Esto encaja con el requisito de 5 pestaÃ±as y mantiene el cÃ³digo simple y auditable.
- **La lÃ³gica fiscal y de validaciÃ³n se aÃ­sla en mÃ³dulos puros** (`src/utils/*`) sin dependencias de React. Esto permite pruebas basadas en propiedades deterministas (ver Correctness Properties) y separa la normativa (Ley 49/2002, Modelo 182, algoritmos de NIF) de la presentaciÃ³n.
- **Semilla embebida en el bundle.** `datos-sinteticos.json` se importa en `src/data/datosSinteticos.js` para que la app funcione como sitio estÃ¡tico (p. ej. GitHub Pages) sin `fetch`. El MÃ³dulo_Almacenamiento clona esta semilla en la primera carga.
- **ImpresiÃ³n nativa del navegador en vez de librerÃ­a PDF.** `window.print()` + `@media print` cumple "imprimible/PDF" sin aÃ±adir dependencias ni riesgo de seguridad; el usuario elige "Guardar como PDF" en el diÃ¡logo del sistema.
- **CSV generado a mano** (no librerÃ­a) para controlar separador `;`, coma decimal, UTF-8 con BOM y entrecomillado, tal como exige la prÃ¡ctica del Modelo 182.
- **Dinero en cÃ©ntimos (enteros) para los cÃ¡lculos** y formateo con `Intl.NumberFormat('es-ES')` solo en la capa de presentaciÃ³n, evitando errores de coma flotante en sumas y deducciones.

## Architecture

```mermaid
flowchart TD
  subgraph UI["Capa de UI (React)"]
    App["App.jsx\nNavegaciÃ³n 5 pestaÃ±as + Alto Contraste + Banner demo"]
    T1["EntidadPanel"]
    T2["DonantesPanel"]
    T3["DonacionesPanel"]
    T4["CertificadosPanel"]
    T5["FiscalPanel\n(Simulador IRPF + Modelo 182)"]
    Footer["FooterLegal + Modales"]
  end
  subgraph CTX["AppStateContext"]
    State["Estado {entidad, donantes, donaciones}"]
    CRUD["API CRUD"]
  end
  subgraph UTILS["LÃ³gica pura (src/utils)"]
    Storage["storage.js"]
    NIF["nif.js (validar, enmascarar)"]
    Fiscal["fiscal.js (IRPF, recurrencia)"]
    M182["modelo182.js (filas + CSV)"]
    Cert["certificados.js (modelos de certificado)"]
    Fmt["formato.js (dinero, fecha)"]
    Don["donaciones.js (ids, periÃ³dicas)"]
  end
  LS[("localStorage")]

  App --> T1 & T2 & T3 & T4 & T5 & Footer
  T1 & T2 & T3 & T4 & T5 --> CTX
  CTX --> Storage
  Storage <--> LS
  T2 --> NIF
  T3 --> Don
  T4 --> Cert
  T5 --> Fiscal & M182
  Don --> Fiscal
```

### Flujo de arranque

```mermaid
sequenceDiagram
  participant B as Navegador
  participant A as App
  participant S as storage.js
  participant L as localStorage
  B->>A: Montar App
  A->>S: cargarEstado()
  S->>L: getItem("atrapavientos.estado")
  alt vacÃ­o o invÃ¡lido
    S->>S: clonar Datos_Semilla
    S->>L: setItem(estado semilla)
    S-->>A: Estado semilla
  else vÃ¡lido
    S-->>A: Estado almacenado
  end
  A->>A: restaurar preferencia alto contraste
```

## Components and Interfaces

### Estructura de carpetas

```
index.html                 (lang="es")
src/
  main.jsx
  App.jsx                  (tablist, alto contraste, banner, skip link)
  data/datosSinteticos.js  (import del JSON de semilla)
  context/AppStateContext.jsx
  components/
    TabNav.jsx             (patrÃ³n WAI-ARIA tabs)
    EntidadPanel.jsx
    DonantesPanel.jsx
    DonanteForm.jsx
    DonacionesPanel.jsx
    DonacionForm.jsx
    CertificadosPanel.jsx
    CertificadoIndividual.jsx
    CertificadoAnual.jsx
    FiscalPanel.jsx        (SimuladorIRPF + exportaciÃ³n Modelo 182)
    FooterLegal.jsx
    Modal.jsx
    HighContrastToggle.jsx
    LiveRegion.jsx
  utils/
    storage.js
    nif.js
    donaciones.js
    fiscal.js
    certificados.js
    modelo182.js
    formato.js
  styles/
    tokens.css             (variables; [data-high-contrast="true"])
    print.css              (@media print)
    app.css
```

### `storage.js` (MÃ³dulo_Almacenamiento)

```
const CLAVE = "atrapavientos.estado";
cargarEstado(): Estado            // lee LS; si vacÃ­o/ invÃ¡lido -> semilla clonada y persistida
guardarEstado(estado): void       // serializa y persiste el Estado completo
reiniciarDemo(): Estado           // fuerza recarga de semilla
esEstadoValido(obj): boolean      // tiene entidad + arrays donantes/donaciones
sanear(estado): Estado            // conserva solo campos del esquema por colecciÃ³n

leerEntidad(estado), actualizarEntidad(estado, patch)
listarDonantes(estado), obtenerDonante(estado, id)
crearDonante(estado, datos), actualizarDonante(estado, id, patch), eliminarDonante(estado, id)  // elimina tambiÃ©n sus donaciones
listarDonaciones(estado), obtenerDonacion(estado, id)
crearDonacion(estado, datos), actualizarDonacion(estado, id, patch), eliminarDonacion(estado, id)
```

Cada mutaciÃ³n devuelve un **nuevo** Estado (inmutable) y el contexto llama a `guardarEstado` en la misma operaciÃ³n. `sanear` usa listas blancas de claves por colecciÃ³n derivadas de la semilla.

### `nif.js`

```
normalizarNIF(valor): string            // mayÃºsculas, sin espacios ni guiones
validarDNI(nif), validarNIE(nif), validarCIF(nif): boolean
validarNIF(nif): boolean                // DNI || NIE || CIF sobre el valor normalizado
enmascararNIF(nif): string              // 9 chars -> "***" + chars[4..7] + "*"
```

### `donaciones.js`

```
proyectosDisponibles(estado): string[]  // ["Libros que Importan (LQI)", ...Ãºnicos del estado]
siguienteIdDonante(estado): string      // "DON-" + (max+1) a 3 cifras
siguienteIdDonacion(estado, ejercicio): string  // "CERT-AAAA-" + (max del aÃ±o +1) a 3 cifras
generarCuotas({fecha, importe, periodicidad, cuotas}): Donacion[]  // fechas espaciadas
validarImporte(valor): boolean           // >0, <=2 decimales
validarFechaNoFutura(fecha, hoy): boolean
```

### `fiscal.js`

```
totalesPorEjercicio(donaciones, donanteId): Map<ejercicio, importeCents>
esRecurrente(totales, ejercicioN): boolean   // N-2>0 && N-1>0 && N-1>=N-2 && N>=N-1
calcularDeduccionIRPF(baseCents, recurrente): {tramo80, tramoGeneral, total, neto, porcentajeGeneral}
```

### `modelo182.js`

```
generarFilas182(estado, ejercicio): Fila182[]   // split 250â‚¬, claves, recurrencia
filasACSV(filas, entidad): string                // ; , UTF-8 BOM, entrecomillado
parseCSV(texto): string[][]                       // inversa para pruebas round-trip
descargarCSV(contenido, nombre): void
```

### `certificados.js`

```
modeloCertificadoIndividual(estado, donacionId): CertModel
modeloCertificadoAnual(estado, donanteId, ejercicio): CertModel
ejerciciosConDonaciones(estado, donanteId): number[]
```

`CertModel` reÃºne datos de donante, entidad, donaciones, menciones legales (art. 16 y 24), fines de interÃ©s general, proyecto y carÃ¡cter irrevocable, de modo que el render y las pruebas comparten la misma fuente.

### `AppStateContext.jsx`

Expone `{ estado, entidad, donantes, donaciones, acciones }`, donde `acciones` envuelve las operaciones de `storage.js` y persiste tras cada cambio. Incluye un `anunciar(mensaje)` para la regiÃ³n `aria-live` global.

## Data Models

Mismos nombres de campo que `data/datos-sinteticos.json`:

- **Entidad**: `denominacion, nif, domicilioFiscal, acogidaLey49_2002, articuloMecenazgo, finesInteresGeneral, representanteLegal`.
- **Donante**: `id ("DON-NNN"), tipo ("fisica"|"juridica"), nombreRazonSocial, nif, domicilioFiscal, codigoProvincia, email, periodicidad ("puntual"|"mensual"|"trimestral"|"anual"), rgpd { consentimientoAceptado, fechaConsentimiento (ISO 8601), versionPolitica }`.
- **DonaciÃ³n**: `id ("CERT-AAAA-NNN"), donanteId, ejercicio (nÃºmero), fecha ("AAAA-MM-DD"), importe (nÃºmero, 2 decimales), formaPago, proyecto, irrevocable (true)`.

Preferencias UI (pestaÃ±a activa, alto contraste) se guardan en claves `localStorage` separadas y no forman parte del Estado persistido de datos.

## Error Handling

- **localStorage corrupto o ausente**: `cargarEstado` captura excepciones de `JSON.parse` y claves faltantes y reinicia con la semilla (Req 1.3).
- **localStorage no disponible / cuota excedida**: se captura la excepciÃ³n de `setItem`, se continÃºa con el Estado en memoria y se anuncia "No se pudieron guardar los cambios en este navegador" en la regiÃ³n `aria-live`.
- **ValidaciÃ³n de formularios**: las funciones de `utils` devuelven errores por campo; los componentes muestran el mensaje junto al control, con `aria-invalid` y `aria-describedby`, y lo anuncian por `aria-live` (Req 3.11).
- **Entidad no acogida a Ley 49/2002**: el Generador_Certificados bloquea la emisiÃ³n con aviso (Req 10.10).
- **Simulador con donante jurÃ­dico o importe invÃ¡lido**: muestra aviso y no calcula (Req 13.8, 13.9).
- **Exportaciones sin datos**: Modelo 182 y certificado anual muestran mensaje y no descargan (Req 11.5, 14.9).
- **SupresiÃ³n de donante**: confirmaciÃ³n en Modal antes de una acciÃ³n destructiva irreversible (Req 16.3).

## Testing Strategy

- **Pruebas unitarias y basadas en propiedades (Vitest + fast-check)** sobre los mÃ³dulos puros `nif`, `donaciones`, `fiscal`, `modelo182`, `certificados`, `storage` y `formato`. fast-check se ejecuta con `numRuns: 100` como mÃ­nimo. Es la estrategia principal porque la normativa fiscal y los algoritmos de NIF son lÃ³gica determinista con espacios de entrada amplios.
- **Pruebas de componente (Vitest + React Testing Library)** para validaciÃ³n de formularios, patrÃ³n de pestaÃ±as, apertura/cierre de modales y flujos de alta/supresiÃ³n. Se expresan como EXAMPLE/EDGE_CASE.
- **Accesibilidad**: comprobaciones automÃ¡ticas con `jest-axe`/`axe-core` sobre cada panel (labels, roles, alt) e **inspecciÃ³n manual** para foco visible, zoom 200 %, 320 px sin scroll horizontal, `prefers-reduced-motion` y contraste (documentada en la lista de comprobaciÃ³n del README). Estas Ã¡reas (CSS, impresiÃ³n, layout responsive) se validan por SMOKE/manual, no por property testing, porque dependen del renderizado del navegador.
- **ImpresiÃ³n**: verificaciÃ³n manual del resultado de `@media print` (SMOKE), mÃ¡s una prueba de que "Imprimir / Guardar PDF" invoca `window.print`.

## Correctness Properties

Cada propiedad se prueba con al menos 100 iteraciones generadas.

### Property 1: Round trip de persistencia
Para todo Estado vÃ¡lido generado, `cargarEstado` tras `guardarEstado(e)` devuelve un Estado igual a `e` (tras saneado), y cualquier operaciÃ³n CRUD deja en `localStorage` exactamente el Estado en memoria.
**Validates: Requirements 1.2, 1.4**

### Property 2: RecuperaciÃ³n ante estado invÃ¡lido
Para toda cadena no-JSON o todo objeto sin las claves `entidad`/`donantes`/`donaciones`, `cargarEstado` devuelve un Estado igual a la semilla.
**Validates: Requirements 1.3**

### Property 3: Saneado al esquema de la semilla
Para todo registro generado con claves adicionales arbitrarias, tras crear o actualizar, el registro persistido contiene Ãºnicamente claves presentes en el esquema de su colecciÃ³n.
**Validates: Requirements 1.5**

### Property 4: CRUD por id consistente
Para toda secuencia de operaciones generadas sobre `donantes`/`donaciones`, tras `crear` un registro `getById` lo devuelve, y tras `eliminar` `getById` devuelve indefinido, sin alterar otros registros.
**Validates: Requirements 1.6**

### Property 5: NavegaciÃ³n circular por teclado
Para todo Ã­ndice de pestaÃ±a `i` en 0..4, Flecha derecha mueve el foco a `(i+1) mod 5` y Flecha izquierda a `(i+4) mod 5`.
**Validates: Requirements 2.4**

### Property 6: ValidaciÃ³n de DNI
Para todo nÃºmero de 8 dÃ­gitos `n`, `n` seguido de `LETRAS[n mod 23]` es vÃ¡lido como DNI, y seguido de cualquier otra letra es invÃ¡lido.
**Validates: Requirements 6.2**

### Property 7: ValidaciÃ³n de NIE
Para todo NIE generado con prefijo X/Y/Z y 7 dÃ­gitos, el valor con la letra de control correcta (sustituyendo X/Y/Z por 0/1/2) es vÃ¡lido y con cualquier otra letra es invÃ¡lido.
**Validates: Requirements 6.3**

### Property 8: ValidaciÃ³n de CIF
Para toda letra inicial admitida y 7 dÃ­gitos generados, el valor con el carÃ¡cter de control calculado por el algoritmo oficial es vÃ¡lido y con un carÃ¡cter alterado es invÃ¡lido.
**Validates: Requirements 6.4**

### Property 9: NormalizaciÃ³n de NIF (metamÃ³rfica)
Para todo NIF vÃ¡lido, insertar espacios o guiones y cambiar mayÃºsculas/minÃºsculas no altera el resultado de `validarNIF`, y `normalizarNIF` produce la forma canÃ³nica en mayÃºsculas sin separadores.
**Validates: Requirements 6.5**

### Property 10: NIF duplicado
Para todo Estado generado y todo donante nuevo cuyo NIF (normalizado) coincide con el de un donante existente, la validaciÃ³n de alta lo rechaza.
**Validates: Requirements 6.7**

### Property 11: CÃ³digo de provincia
Para toda cadena generada, la validaciÃ³n de `codigoProvincia` la acepta si y solo si son dos dÃ­gitos entre 01 y 52.
**Validates: Requirements 6.8**

### Property 12: Campos obligatorios y consentimiento en el alta
Para todo donante generado, la validaciÃ³n de alta falla si y solo si falta algÃºn campo obligatorio, el NIF es invÃ¡lido o la casilla de consentimiento no estÃ¡ marcada.
**Validates: Requirements 5.3, 6.9, 7.3**

### Property 13: Formato de NIF de entidad
Para toda cadena generada, la validaciÃ³n del NIF de entidad la acepta si y solo si es una letra Aâ€“W seguida de 7 dÃ­gitos y un carÃ¡cter de control.
**Validates: Requirements 5.4**

### Property 14: Registro RGPD del consentimiento
Para toda alta vÃ¡lida con un reloj fijo, `rgpd` queda con `consentimientoAceptado=true`, `fechaConsentimiento` en ISO 8601 igual al instante del reloj y `versionPolitica` igual a la VersiÃ³n_PolÃ­tica.
**Validates: Requirements 7.4**

### Property 15: Id de donante consecutivo
Para todo Estado generado, `siguienteIdDonante` devuelve `DON-` con el nÃºmero mÃ¡ximo existente mÃ¡s uno (a 3 cifras) y no colisiona con ningÃºn id presente.
**Validates: Requirements 6.10**

### Property 16: Enmascarado de NIF
Para toda cadena de 9 caracteres, `enmascararNIF` devuelve longitud 8, empieza por `***`, termina en `*` y sus caracteres centrales son los caracteres 5.Âº a 8.Âº del original.
**Validates: Requirements 6.12**

### Property 17: CatÃ¡logo de proyectos
Para todo Estado generado, `proyectosDisponibles` incluye "Libros que Importan (LQI)", incluye todos los proyectos presentes en las donaciones y no contiene duplicados.
**Validates: Requirements 8.3**

### Property 18: ValidaciÃ³n de importe
Para todo nÃºmero generado, `validarImporte` lo acepta si y solo si es mayor que 0 y tiene como mÃ¡ximo 2 decimales.
**Validates: Requirements 8.4**

### Property 19: ValidaciÃ³n de fecha de donaciÃ³n
Para toda fecha generada respecto a un "hoy" fijo, la validaciÃ³n la acepta si y solo si no estÃ¡ vacÃ­a y no es posterior a hoy.
**Validates: Requirements 8.5**

### Property 20: Ejercicio e irrevocabilidad
Para toda donaciÃ³n puntual creada con fecha vÃ¡lida, `ejercicio` es igual al aÃ±o de la fecha e `irrevocable` es `true`.
**Validates: Requirements 8.6**

### Property 21: Id de donaciÃ³n consecutivo por ejercicio
Para todo Estado y ejercicio generados, `siguienteIdDonacion` devuelve `CERT-AAAA-` con el mÃ¡ximo de ese aÃ±o mÃ¡s uno y no colisiona con ids existentes.
**Validates: Requirements 8.7**

### Property 22: GeneraciÃ³n de donaciones periÃ³dicas
Para toda periodicidad y nÃºmero de cuotas entre 1 y 12, `generarCuotas` produce ese nÃºmero de donaciones con el mismo importe, fechas espaciadas segÃºn la periodicidad e ids Ãºnicos; si la Ãºltima cuota supera "hoy", la generaciÃ³n se rechaza.
**Validates: Requirements 8.8, 8.9**

### Property 23: Filtro e indicadores del histÃ³rico
Para todo conjunto de donaciones generado, el listado ordenado por fecha descendente es una permutaciÃ³n del conjunto; filtrar por `donanteId` devuelve exactamente las donaciones de ese donante, y el total mostrado es su nÃºmero y la suma de sus importes.
**Validates: Requirements 9.1, 9.2, 9.3, 9.4**

### Property 24: Contenido del certificado individual
Para toda donaciÃ³n/donante/entidad generados y acogidos a la Ley 49/2002, el modelo del certificado contiene el NIF completo del donante y de la entidad, sus nombres y domicilios, la menciÃ³n a los artÃ­culos 16 y 24, la fecha, el importe, el `id`, los fines de interÃ©s general, el proyecto y el carÃ¡cter irrevocable.
**Validates: Requirements 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8**

### Property 25: AgregaciÃ³n del certificado anual
Para todo Estado, donante y ejercicio generados, el certificado anual lista exactamente las donaciones de ese donante en ese ejercicio, su importe total es la suma de las listadas, los ejercicios seleccionables son los aÃ±os distintos con donaciones del donante, e incluye las mismas menciones legales que el individual.
**Validates: Requirements 11.1, 11.3, 11.4, 11.6**

### Property 26: FÃ³rmula de deducciÃ³n IRPF
Para toda base de deducciÃ³n `B >= 0` y bandera de recurrencia, `calcularDeduccionIRPF` devuelve `0,8Â·min(B,250) + rÂ·max(Bâˆ’250,0)` con `r = 0,40` sin recurrencia y `r = 0,45` con recurrencia; ademÃ¡s `tramo80 + tramoGeneral = total`, `neto = B âˆ’ total`, el resultado no supera `B`, es monÃ³tono no decreciente en `B` y tiene como mÃ¡ximo 2 decimales.
**Validates: Requirements 13.1, 13.2, 13.3, 13.6, 13.7**

### Property 27: DetecciÃ³n de recurrencia
Para todo mapa de totales anuales generado, `esRecurrente(N)` es verdadero si y solo si los totales de Nâˆ’2 y Nâˆ’1 son mayores que 0, el de Nâˆ’1 es mayor o igual que el de Nâˆ’2 y el de N es mayor o igual que el de Nâˆ’1.
**Validates: Requirements 13.4**

### Property 28: ConservaciÃ³n de importes en el Modelo 182
Para todo Estado y ejercicio generados, la suma de la columna IMPORTE de las filas de cada NIF declarado es igual al total anual de donaciones de ese donante, y todas las filas incluyen el NIF completo del declarante y del declarado.
**Validates: Requirements 14.3, 14.8**

### Property 29: Desglose de filas del Modelo 182
Para toda persona fÃ­sica con total anual superior a 250 â‚¬, se generan exactamente dos filas (250 â‚¬ al 80 % y el exceso al 40 % o 45 % segÃºn recurrencia) y una sola fila al 80 % si el total no supera 250 â‚¬; para toda persona jurÃ­dica se genera una fila al 40 % (o 50 % si es recurrente); CLAVE es "A", NATURALEZA es "F"/"J" y RECURRENCIA es "1"/"2" segÃºn corresponda.
**Validates: Requirements 14.4, 14.5, 14.6**

### Property 30: Round trip del CSV
Para toda matriz de celdas generada que incluya separadores, comillas y saltos de lÃ­nea, `parseCSV(filasACSV(...))` devuelve las mismas celdas.
**Validates: Requirements 14.7**

### Property 31: ExportaciÃ³n JSON de derechos ARCO
Para todo Estado y donante generados, el JSON exportado se parsea al registro completo del donante y exactamente a sus donaciones (las de su `donanteId`).
**Validates: Requirements 16.2**

### Property 32: SupresiÃ³n de donante
Para todo Estado y donante generados, tras la supresiÃ³n no existe ningÃºn donante con ese `id` ni ninguna donaciÃ³n con ese `donanteId`, y el resto de donantes y donaciones permanece sin cambios.
**Validates: Requirements 16.4**
