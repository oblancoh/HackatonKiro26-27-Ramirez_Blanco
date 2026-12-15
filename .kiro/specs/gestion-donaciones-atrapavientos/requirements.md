# Requirements Document

## Introduction

Aplicación web 100 % frontend (React + Vite, interfaz en español) para que la "Asociación Cultural Atrapavientos (Entorno Demo)" gestione donaciones dinerarias y emita certificados fiscales conforme a la Ley 49/2002, de 23 de diciembre. La aplicación toma como estado inicial la estructura exacta de `data/datos-sinteticos.json` (objetos `entidad`, `donantes` y `donaciones`) y persiste todos los cambios en `localStorage`. Incluye un simulador de deducción en el IRPF, exportación CSV para el Modelo 182, cumplimiento de WCAG 2.1 AA, diseño responsive desde 320 px y medidas de protección de datos (RGPD, LOPDGDD y LSSI). Todos los datos son sintéticos y los textos legales son orientativos.

## Glossary

- **Aplicación**: la aplicación web React + Vite completa, servida como sitio estático.
- **Módulo_Almacenamiento**: el módulo `src/utils/storage.js` que inicializa, lee y escribe el estado en `localStorage`.
- **Estado**: objeto con las claves `entidad`, `donantes` y `donaciones`, con los mismos campos que `data/datos-sinteticos.json`.
- **Datos_Semilla**: el contenido de `data/datos-sinteticos.json`.
- **Navegación_Pestañas**: el componente de navegación con las 5 pestañas: Entidad, Donantes, Donaciones, Certificados, y Simulador IRPF y Modelo 182.
- **Interruptor_Alto_Contraste**: el botón que activa o desactiva el atributo `data-high-contrast="true"` en el elemento `<html>`.
- **Banner_Demo**: aviso visible que indica que todos los datos son sintéticos.
- **Ficha_Entidad**: el formulario editable con los datos de la entidad.
- **Gestor_Donantes**: el componente de alta y listado de donantes.
- **Validador_NIF**: la función que valida DNI, NIE y NIF de personas jurídicas (CIF) con su dígito o letra de control.
- **Enmascarador_NIF**: la función que transforma un NIF de 9 caracteres al formato `***` + caracteres 5.º a 8.º + `*` (por ejemplo, `00000001R` → `***0001*`).
- **Gestor_Donaciones**: el componente de registro y listado histórico de donaciones.
- **Donación_Puntual**: donación registrada como un único movimiento.
- **Donación_Periódica**: conjunto de donaciones de igual importe generadas a partir de una periodicidad (mensual, trimestral o anual) y un número de cuotas.
- **Proyecto**: proyecto de Atrapavientos al que se vincula una donación (por ejemplo, "Libros que Importan (LQI)").
- **Ejercicio**: año natural al que corresponde una donación (campo `ejercicio`).
- **Generador_Certificados**: el componente que genera el Certificado_Individual y el Certificado_Anual.
- **Certificado_Individual**: certificado de una única donación con el contenido del artículo 24 de la Ley 49/2002.
- **Certificado_Anual**: certificado que agrupa todas las donaciones de un donante en un Ejercicio.
- **Simulador_IRPF**: el componente que calcula la deducción estimada en el IRPF de una persona física.
- **Donante_Recurrente**: persona donante que, para un Ejercicio N, donó a la entidad en los Ejercicios N-2 y N-1, con importe total de N-1 igual o superior al de N-2 e importe total de N igual o superior al de N-1.
- **Exportador_Modelo182**: la función que genera el fichero CSV de la declaración informativa de donativos (Modelo 182).
- **Pie_Legal**: el pie de página con enlaces a Aviso Legal y Política de Privacidad.
- **Modal**: cuadro de diálogo accesible (`role="dialog"`, `aria-modal="true"`) con foco atrapado y cierre con Escape.
- **Gestor_Derechos_ARCO**: los controles por donante para exportar sus datos en JSON y suprimirlos.
- **Versión_Política**: identificador de la versión vigente de la política de privacidad (`v1.0-demo`).

## Requirements

### Requirement 1: Inicialización y persistencia en localStorage

**User Story:** Como responsable de gestión de la entidad, quiero que la aplicación arranque con los datos de demostración y conserve mis cambios, para poder trabajar sin servidor.

#### Acceptance Criteria

1. WHEN la Aplicación se carga y `localStorage` no contiene Estado, THE Módulo_Almacenamiento SHALL inicializar el Estado con una copia de los Datos_Semilla.
2. WHEN la Aplicación se carga y `localStorage` contiene un Estado válido, THE Módulo_Almacenamiento SHALL usar el Estado almacenado sin sobrescribirlo con los Datos_Semilla.
3. IF el contenido almacenado en `localStorage` no es JSON válido o no contiene las claves `entidad`, `donantes` y `donaciones`, THEN THE Módulo_Almacenamiento SHALL reinicializar el Estado con los Datos_Semilla.
4. WHEN se crea, actualiza o elimina un registro, THE Módulo_Almacenamiento SHALL guardar el Estado completo en `localStorage` en la misma operación.
5. THE Módulo_Almacenamiento SHALL conservar en cada registro únicamente los nombres de campo presentes en los Datos_Semilla para su colección.
6. THE Módulo_Almacenamiento SHALL ofrecer operaciones de lectura, creación, actualización y eliminación por `id` para las colecciones `donantes` y `donaciones`, y de lectura y actualización para `entidad`.

### Requirement 2: Estructura base y navegación por pestañas

**User Story:** Como persona usuaria, quiero moverme entre las secciones de la aplicación con ratón o teclado, para encontrar cada función rápidamente.

#### Acceptance Criteria

1. THE Aplicación SHALL declarar `lang="es"` en el elemento `<html>`.
2. THE Navegación_Pestañas SHALL mostrar exactamente 5 pestañas en este orden: Entidad, Donantes, Donaciones, Certificados, y Simulador IRPF y Modelo 182.
3. THE Navegación_Pestañas SHALL implementar el patrón WAI-ARIA de pestañas con `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected` y `aria-controls`.
4. WHEN la persona usuaria pulsa Flecha derecha o Flecha izquierda sobre una pestaña, THE Navegación_Pestañas SHALL mover el foco a la pestaña siguiente o anterior de forma circular.
5. WHEN la persona usuaria pulsa Inicio o Fin sobre una pestaña, THE Navegación_Pestañas SHALL mover el foco a la primera o a la última pestaña.
6. WHEN la persona usuaria activa una pestaña con clic, Intro o Espacio, THE Navegación_Pestañas SHALL mostrar su panel y ocultar los demás.
7. THE Aplicación SHALL mostrar el Banner_Demo en la parte superior de todas las vistas con el texto "Entorno de demostración: todos los datos son sintéticos".
8. THE Aplicación SHALL usar una jerarquía de encabezados con un único `<h1>` y encabezados `<h2>` por panel sin saltos de nivel.
9. THE Aplicación SHALL proporcionar un enlace "Saltar al contenido principal" como primer elemento enfocable.

### Requirement 3: Accesibilidad visual y modo de alto contraste

**User Story:** Como persona con baja visión, quiero un diseño legible y un modo de alto contraste, para usar la aplicación sin barreras.

#### Acceptance Criteria

1. THE Aplicación SHALL usar la paleta por defecto con fondo `#faf8f5`, texto `#1c1917` y color primario `#b91c1c`.
2. THE Aplicación SHALL mantener una relación de contraste mínima de 4,5:1 entre el texto normal y su fondo en el modo por defecto y en el modo de alto contraste.
3. WHEN la persona usuaria activa el Interruptor_Alto_Contraste, THE Aplicación SHALL establecer `data-high-contrast="true"` en el elemento `<html>` y aplicar la paleta de alto contraste.
4. WHEN la persona usuaria desactiva el Interruptor_Alto_Contraste, THE Aplicación SHALL eliminar el atributo `data-high-contrast` del elemento `<html>`.
5. THE Interruptor_Alto_Contraste SHALL exponer su estado mediante `aria-pressed`.
6. WHEN la Aplicación se carga, THE Aplicación SHALL restaurar la preferencia de alto contraste guardada en `localStorage`.
7. WHILE un elemento interactivo tiene el foco de teclado, THE Aplicación SHALL mostrar un indicador de foco visible mediante `:focus-visible` con un contorno de al menos 2 px.
8. THE Aplicación SHALL asociar cada control de formulario a un elemento `<label>` mediante `for`/`id` o anidamiento.
9. THE Aplicación SHALL proporcionar texto alternativo en todas las imágenes informativas y `alt=""` en las decorativas.
10. WHILE el sistema operativo indica `prefers-reduced-motion: reduce`, THE Aplicación SHALL desactivar transiciones y animaciones.
11. WHEN se produce un error de validación en un formulario, THE Aplicación SHALL mostrar el mensaje junto al campo, vincularlo con `aria-describedby`, marcar el campo con `aria-invalid="true"` y anunciarlo mediante una región `aria-live`.

### Requirement 4: Diseño responsive

**User Story:** Como persona usuaria en el móvil, quiero que todas las pantallas se adapten, para trabajar desde cualquier dispositivo.

#### Acceptance Criteria

1. WHILE el ancho de la ventana es de 320 px o superior, THE Aplicación SHALL mostrar todo el contenido sin desplazamiento horizontal de la página.
2. WHILE el ancho de la ventana es inferior a 640 px, THE Aplicación SHALL presentar las tablas de listados como tarjetas apiladas con la etiqueta de cada dato visible.
3. THE Aplicación SHALL dar a botones, pestañas y enlaces de acción un área de pulsación mínima de 44 × 44 px.
4. WHILE el navegador aplica un zoom del 200 %, THE Aplicación SHALL mantener todo el contenido y la funcionalidad accesibles sin pérdida de información.

### Requirement 5: Ficha de la entidad

**User Story:** Como responsable de gestión, quiero consultar y editar los datos de la entidad, para que los certificados muestren la información correcta.

#### Acceptance Criteria

1. THE Ficha_Entidad SHALL mostrar en campos editables `denominacion`, `nif`, `domicilioFiscal`, `acogidaLey49_2002`, `articuloMecenazgo`, `finesInteresGeneral` y `representanteLegal`.
2. WHEN la persona usuaria guarda la Ficha_Entidad con datos válidos, THE Ficha_Entidad SHALL actualizar `entidad` en el Estado y mostrar un mensaje de confirmación en una región `aria-live`.
3. IF la persona usuaria intenta guardar la Ficha_Entidad con `denominacion`, `nif` o `domicilioFiscal` vacíos, THEN THE Ficha_Entidad SHALL impedir el guardado y mostrar un error en cada campo vacío.
4. IF el `nif` de la entidad no sigue el formato de persona jurídica (una letra de A a W seguida de 7 dígitos y un carácter de control alfanumérico), THEN THE Ficha_Entidad SHALL impedir el guardado y mostrar un error de formato.
5. THE Ficha_Entidad SHALL indicar de forma visible si la entidad está acogida al régimen fiscal de la Ley 49/2002.

### Requirement 6: Alta y listado de donantes

**User Story:** Como responsable de gestión, quiero dar de alta donantes con NIF válido y ver un listado que proteja sus datos, para registrar donaciones con seguridad.

#### Acceptance Criteria

1. THE Gestor_Donantes SHALL ofrecer un formulario de alta con los campos `tipo` (física o jurídica), `nombreRazonSocial`, `nif`, `domicilioFiscal`, `codigoProvincia`, `email` y `periodicidad`.
2. THE Validador_NIF SHALL aceptar un DNI de 8 dígitos seguido de la letra de control correspondiente al resto de dividir el número entre 23.
3. THE Validador_NIF SHALL aceptar un NIE que empiece por X, Y o Z, seguido de 7 dígitos y la letra de control calculada sustituyendo X, Y y Z por 0, 1 y 2.
4. THE Validador_NIF SHALL aceptar un NIF de persona jurídica con letra inicial, 7 dígitos y carácter de control calculado según el algoritmo oficial de CIF.
5. THE Validador_NIF SHALL normalizar el NIF a mayúsculas y sin espacios ni guiones antes de validarlo.
6. IF el NIF introducido no supera el Validador_NIF, THEN THE Gestor_Donantes SHALL impedir el alta y mostrar el mensaje "NIF no válido".
7. IF el NIF introducido ya pertenece a otro donante, THEN THE Gestor_Donantes SHALL impedir el alta y mostrar el mensaje "Ya existe un donante con este NIF".
8. IF `codigoProvincia` no es un número de dos dígitos entre 01 y 52, THEN THE Gestor_Donantes SHALL impedir el alta y mostrar un error en el campo.
9. IF `nombreRazonSocial`, `nif` o `domicilioFiscal` están vacíos, THEN THE Gestor_Donantes SHALL impedir el alta y mostrar un error en cada campo vacío.
10. WHEN el alta es válida, THE Gestor_Donantes SHALL crear el donante con un `id` con formato `DON-NNN` consecutivo al mayor existente.
11. THE Gestor_Donantes SHALL mostrar el listado de donantes con el NIF transformado por el Enmascarador_NIF.
12. THE Enmascarador_NIF SHALL devolver, para un NIF de 9 caracteres, la cadena `***` seguida de los caracteres 5.º a 8.º y de un `*` final.

### Requirement 7: Consentimiento RGPD en el alta de donantes

**User Story:** Como persona donante, quiero dar mi consentimiento de forma expresa e informada, para controlar el uso de mis datos.

#### Acceptance Criteria

1. THE Gestor_Donantes SHALL mostrar en el formulario de alta una casilla de consentimiento RGPD desmarcada por defecto.
2. THE Gestor_Donantes SHALL mostrar junto a la casilla la información básica de protección de datos (responsable, finalidad, legitimación, destinatarios y derechos) con enlace a la Política de Privacidad.
3. IF la persona usuaria envía el formulario de alta sin marcar la casilla de consentimiento, THEN THE Gestor_Donantes SHALL impedir el alta y mostrar el mensaje "Debe aceptar la política de privacidad".
4. WHEN el alta es válida, THE Gestor_Donantes SHALL guardar en `rgpd` los valores `consentimientoAceptado: true`, `fechaConsentimiento` con la fecha y hora actual en formato ISO 8601 y `versionPolitica` igual a la Versión_Política.
5. THE Gestor_Donantes SHALL mostrar en el listado la fecha del consentimiento y la versión de política aceptada por cada donante.

### Requirement 8: Registro de donaciones dinerarias

**User Story:** Como responsable de gestión, quiero registrar donaciones puntuales y periódicas vinculadas a proyectos, para disponer de la información fiscal de cada aportación.

#### Acceptance Criteria

1. THE Gestor_Donaciones SHALL ofrecer un formulario con los campos donante, fecha, importe, `formaPago`, Proyecto y tipo (Donación_Puntual o Donación_Periódica).
2. THE Gestor_Donaciones SHALL ofrecer como `formaPago` las opciones "Transferencia bancaria", "Domiciliación bancaria", "Tarjeta", "Bizum" y "Efectivo".
3. THE Gestor_Donaciones SHALL ofrecer como Proyecto la lista de proyectos de Atrapavientos, que incluye "Libros que Importan (LQI)" y cualquier proyecto presente en el Estado.
4. IF el importe es menor o igual que 0 o tiene más de 2 decimales, THEN THE Gestor_Donaciones SHALL impedir el registro y mostrar un error en el campo importe.
5. IF la fecha está vacía o es posterior a la fecha actual, THEN THE Gestor_Donaciones SHALL impedir el registro y mostrar un error en el campo fecha.
6. WHEN se registra una Donación_Puntual válida, THE Gestor_Donaciones SHALL crear una donación con `ejercicio` igual al año de la fecha e `irrevocable: true`.
7. THE Gestor_Donaciones SHALL asignar a cada nueva donación un `id` con formato `CERT-AAAA-NNN`, donde AAAA es el Ejercicio y NNN es consecutivo al mayor existente en ese Ejercicio.
8. WHEN se registra una Donación_Periódica válida con periodicidad y número de cuotas entre 1 y 12, THE Gestor_Donaciones SHALL crear una donación por cuota con fechas separadas según la periodicidad desde la fecha inicial.
9. IF alguna cuota de una Donación_Periódica tiene fecha posterior a la fecha actual, THEN THE Gestor_Donaciones SHALL impedir el registro y mostrar un error que indique el número máximo de cuotas permitidas.
10. WHEN se registra una Donación_Periódica válida, THE Gestor_Donaciones SHALL actualizar la `periodicidad` del donante con la periodicidad elegida.
11. THE Gestor_Donaciones SHALL ofrecer en el selector de donante únicamente donantes existentes en el Estado.

### Requirement 9: Histórico de donaciones filtrable

**User Story:** Como responsable de gestión, quiero consultar el histórico de donaciones y filtrarlo por donante, para responder consultas y preparar certificados.

#### Acceptance Criteria

1. THE Gestor_Donaciones SHALL mostrar el histórico con `id`, donante, NIF enmascarado, fecha, Ejercicio, importe, `formaPago` y Proyecto, ordenado por fecha descendente.
2. WHEN la persona usuaria selecciona un donante en el filtro, THE Gestor_Donaciones SHALL mostrar únicamente las donaciones con ese `donanteId`.
3. WHEN la persona usuaria selecciona "Todos" en el filtro, THE Gestor_Donaciones SHALL mostrar todas las donaciones.
4. THE Gestor_Donaciones SHALL mostrar el número de donaciones y la suma de importes de la vista filtrada.
5. THE Aplicación SHALL formatear los importes con el formato monetario `es-ES` en euros (por ejemplo, "1.250,00 €") y las fechas con formato `dd/mm/aaaa`.
6. IF el filtro no produce resultados, THEN THE Gestor_Donaciones SHALL mostrar el mensaje "No hay donaciones para el filtro seleccionado".

### Requirement 10: Certificado individual de donación

**User Story:** Como persona donante, quiero un certificado de mi donación válido según el artículo 24 de la Ley 49/2002, para aplicar la deducción fiscal.

#### Acceptance Criteria

1. WHEN la persona usuaria selecciona una donación y pulsa "Generar certificado", THE Generador_Certificados SHALL mostrar el Certificado_Individual de esa donación.
2. THE Certificado_Individual SHALL incluir el NIF completo, el nombre o razón social y el domicilio fiscal de la persona donante.
3. THE Certificado_Individual SHALL incluir la denominación, el NIF completo y el domicilio fiscal de la entidad.
4. THE Certificado_Individual SHALL incluir la mención expresa de que la entidad está incluida entre las entidades beneficiarias del mecenazgo del artículo 16 de la Ley 49/2002.
5. THE Certificado_Individual SHALL citar el artículo 24 de la Ley 49/2002 como fundamento del certificado.
6. THE Certificado_Individual SHALL incluir la fecha y el importe de la donación, el número de certificado (`id`) y la forma de pago.
7. THE Certificado_Individual SHALL indicar que la donación se destina a los fines de interés general de la entidad, mostrando `finesInteresGeneral` y el Proyecto.
8. THE Certificado_Individual SHALL indicar el carácter irrevocable de la donación.
9. THE Certificado_Individual SHALL incluir el lugar y la fecha de emisión y el espacio de firma de `representanteLegal`.
10. IF `acogidaLey49_2002` de la entidad es `false`, THEN THE Generador_Certificados SHALL impedir la generación de certificados y mostrar el aviso "La entidad no está acogida a la Ley 49/2002".

### Requirement 11: Certificado anual por ejercicio

**User Story:** Como persona donante, quiero un único certificado con todas mis donaciones del año, para simplificar mi declaración.

#### Acceptance Criteria

1. WHEN la persona usuaria selecciona un donante y un Ejercicio y pulsa "Generar certificado anual", THE Generador_Certificados SHALL mostrar el Certificado_Anual con todas las donaciones de ese donante en ese Ejercicio.
2. THE Certificado_Anual SHALL incluir una tabla con la fecha, el importe, la forma de pago y el Proyecto de cada donación del Ejercicio.
3. THE Certificado_Anual SHALL incluir el importe total del Ejercicio igual a la suma de los importes listados.
4. THE Certificado_Anual SHALL incluir los mismos datos de identificación, la mención a los artículos 16 y 24, el destino a fines de interés general y el carácter irrevocable exigidos al Certificado_Individual.
5. IF el donante no tiene donaciones en el Ejercicio seleccionado, THEN THE Generador_Certificados SHALL mostrar el mensaje "No constan donaciones en el ejercicio seleccionado" y no generar el certificado.
6. THE Generador_Certificados SHALL ofrecer como Ejercicios seleccionables solo los años con donaciones del donante seleccionado.

### Requirement 12: Impresión y exportación a PDF de certificados

**User Story:** Como responsable de gestión, quiero imprimir o guardar en PDF los certificados, para entregarlos a las personas donantes.

#### Acceptance Criteria

1. WHEN la persona usuaria pulsa "Imprimir / Guardar PDF", THE Generador_Certificados SHALL invocar el diálogo de impresión del navegador.
2. WHILE se imprime, THE Aplicación SHALL ocultar mediante `@media print` la navegación, el pie, los formularios y los botones, y mostrar solo el certificado.
3. WHILE se imprime, THE Aplicación SHALL renderizar el certificado en formato A4 con texto negro sobre fondo blanco.
4. WHILE se imprime, THE Aplicación SHALL incluir en el certificado la nota "Documento de demostración generado con datos sintéticos".

### Requirement 13: Simulador de deducción en el IRPF

**User Story:** Como persona donante física, quiero estimar mi deducción en el IRPF, para conocer el beneficio fiscal de mi donación.

#### Acceptance Criteria

1. THE Simulador_IRPF SHALL calcular la deducción como el 80 % de la parte de la base de deducción hasta 250 € más el porcentaje general sobre la parte que exceda de 250 €.
2. WHILE el donante no es Donante_Recurrente en el Ejercicio simulado, THE Simulador_IRPF SHALL aplicar un porcentaje general del 40 %.
3. WHILE el donante es Donante_Recurrente en el Ejercicio simulado, THE Simulador_IRPF SHALL aplicar un porcentaje general del 45 %.
4. WHEN la persona usuaria selecciona un donante de tipo física y un Ejercicio, THE Simulador_IRPF SHALL usar como base de deducción la suma de importes de sus donaciones en ese Ejercicio y determinar la recurrencia a partir de las donaciones de los Ejercicios N-1 y N-2.
5. WHEN la persona usuaria modifica el importe a simular, THE Simulador_IRPF SHALL recalcular la deducción sin recargar la página y anunciar el resultado en una región `aria-live="polite"`.
6. THE Simulador_IRPF SHALL mostrar el desglose del tramo al 80 %, del tramo al porcentaje general, la deducción total y el coste neto (importe menos deducción).
7. THE Simulador_IRPF SHALL redondear los importes calculados a 2 decimales.
8. IF el importe a simular es negativo o no numérico, THEN THE Simulador_IRPF SHALL mostrar un error y no calcular la deducción.
9. IF el donante seleccionado es de tipo jurídica, THEN THE Simulador_IRPF SHALL mostrar el aviso "El simulador IRPF solo aplica a personas físicas".
10. THE Simulador_IRPF SHALL mostrar el aviso de que el cálculo es orientativo y está sujeto al límite del 10 % de la base liquidable.

### Requirement 14: Exportación CSV del Modelo 182

**User Story:** Como responsable de gestión, quiero exportar los datos del Modelo 182, para presentar la declaración informativa de donativos.

#### Acceptance Criteria

1. WHEN la persona usuaria selecciona un Ejercicio y pulsa "Exportar Modelo 182 (CSV)", THE Exportador_Modelo182 SHALL descargar un fichero `modelo182_<ejercicio>.csv`.
2. THE Exportador_Modelo182 SHALL incluir una fila de cabecera con las columnas NIF_DECLARANTE, EJERCICIO, NIF_DECLARADO, NIF_REPRESENTANTE, APELLIDOS_NOMBRE_RAZON_SOCIAL, CODIGO_PROVINCIA, CLAVE, PORCENTAJE_DEDUCCION, IMPORTE, EN_ESPECIE, NATURALEZA y RECURRENCIA.
3. THE Exportador_Modelo182 SHALL agrupar las donaciones por donante y por porcentaje de deducción, de modo que la suma de IMPORTE por donante sea igual a la suma de sus donaciones del Ejercicio.
4. WHERE el donante es persona física con importe anual superior a 250 €, THE Exportador_Modelo182 SHALL generar una fila de 250 € con porcentaje 80 y otra fila con el exceso al porcentaje 40 o 45 según la recurrencia.
5. WHERE el donante es persona jurídica, THE Exportador_Modelo182 SHALL generar una fila con porcentaje 40, o 50 si es Donante_Recurrente.
6. THE Exportador_Modelo182 SHALL rellenar CLAVE con "A", NATURALEZA con "F" o "J", RECURRENCIA con "1" si es Donante_Recurrente o "2" en caso contrario, y EN_ESPECIE vacío.
7. THE Exportador_Modelo182 SHALL usar punto y coma como separador, coma decimal en IMPORTE, codificación UTF-8 con BOM y entrecomillar los valores que contengan separador, comillas o saltos de línea.
8. THE Exportador_Modelo182 SHALL incluir el NIF completo de declarante y declarados.
9. IF no hay donaciones en el Ejercicio seleccionado, THEN THE Exportador_Modelo182 SHALL mostrar el mensaje "No hay donaciones en el ejercicio seleccionado" y no descargar ningún fichero.

### Requirement 15: Pie legal y textos RGPD

**User Story:** Como persona usuaria, quiero acceder desde cualquier vista al aviso legal y a la política de privacidad, para conocer cómo se tratan mis datos.

#### Acceptance Criteria

1. THE Pie_Legal SHALL mostrarse en todas las vistas con botones "Aviso Legal" y "Política de Privacidad".
2. WHEN la persona usuaria activa "Aviso Legal" o "Política de Privacidad", THE Aplicación SHALL abrir el Modal correspondiente y mover el foco a su encabezado.
3. WHILE un Modal está abierto, THE Aplicación SHALL mantener el foco de teclado dentro del Modal.
4. WHEN la persona usuaria pulsa Escape o el botón "Cerrar" de un Modal, THE Aplicación SHALL cerrar el Modal y devolver el foco al control que lo abrió.
5. THE Aplicación SHALL indicar en ambos textos legales que son orientativos y que la entidad y sus datos son ficticios.
6. THE Aplicación SHALL incluir en la Política de Privacidad el responsable, la finalidad, la base jurídica, el plazo de conservación, los destinatarios, los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad, y la Versión_Política.

### Requirement 16: Derechos ARCO por donante

**User Story:** Como persona donante, quiero obtener una copia de mis datos y solicitar su supresión, para ejercer mis derechos de protección de datos.

#### Acceptance Criteria

1. THE Gestor_Derechos_ARCO SHALL mostrar en cada fila del listado de donantes los botones "Exportar datos (JSON)" y "Suprimir donante", con un nombre accesible que incluya el nombre del donante.
2. WHEN la persona usuaria pulsa "Exportar datos (JSON)", THE Gestor_Derechos_ARCO SHALL descargar un fichero `donante_<id>.json` con el registro completo del donante y todas sus donaciones.
3. WHEN la persona usuaria pulsa "Suprimir donante", THE Gestor_Derechos_ARCO SHALL abrir un Modal de confirmación que advierta de la eliminación de sus donaciones asociadas y de la obligación de conservación fiscal.
4. WHEN la persona usuaria confirma la supresión, THE Gestor_Derechos_ARCO SHALL eliminar del Estado el donante y todas las donaciones con su `donanteId`.
5. WHEN la persona usuaria cancela la supresión, THE Gestor_Derechos_ARCO SHALL cerrar el Modal sin modificar el Estado.
6. WHEN la supresión se completa, THE Gestor_Derechos_ARCO SHALL anunciar el resultado en una región `aria-live`.
