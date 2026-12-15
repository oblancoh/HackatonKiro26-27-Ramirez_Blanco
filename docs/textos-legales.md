# Marco Legal y Fiscal Orientativo — Asociación Cultural Atrapavientos (Zaragoza)

> **AVISO DEMO HACKATHON:** Documentación legal y fiscal orientativa elaborada para el prototipo del Hackathon AWS × Campus Digital FP sobre el caso de **Asociación Cultural Atrapavientos**. Todos los datos personales, NIF (`G99000001`) y cifras económicas mostradas en la aplicación son **100 % sintéticos y ficticios**.

---

## 1. Protección de Datos (RGPD, LOPDGDD y LSSI-CE)
En cumplimiento del Reglamento (UE) 2016/679 (RGPD), la Ley Orgánica 3/2018 (LOPDGDD) y la Ley 34/2002 (LSSI-CE):

- **Responsable del tratamiento (Entorno Demo):** Asociación Cultural Atrapavientos, con NIF sintético `G99000001` y domicilio en Apartado de Correos 17, 50080 Zaragoza (Aragón).
- **Finalidad del tratamiento:** Gestionar las donaciones dinerarias recibidas, emitir los certificados fiscales válidos para el IRPF/IS (art. 24 Ley 49/2002) y confeccionar la declaración informativa anual de donativos (**Modelo 182**) ante la Agencia Estatal de Administración Tributaria (AEAT).
- **Base jurídica (Legitimación):**
  - **Cumplimiento de una obligación legal (Art. 6.1.c RGPD):** Aplicación de la Ley 49/2002 de régimen fiscal de las entidades sin fines lucrativos y presentación obligatoria del Modelo 182.
  - **Consentimiento expreso del interesado (Art. 6.1.a RGPD):** Exclusivamente para el envío opcional de comunicaciones sobre los talleres y campañas de fomento de la lectura (casilla independiente y desmarcada por defecto).
- **Plazo de conservación:** Los datos vinculados a certificados fiscales se conservarán bloqueados durante el plazo mínimo de **4 años** de prescripción tributaria (Ley General Tributaria).
- **Garantías técnicas y derechos ARSULIPO:** Enmascaramiento parcial del NIF en listados en pantalla (`***0001*`), registro de versión de política aceptada y fecha, y herramientas directas de acceso, rectificación, exportación (portabilidad JSON) y supresión por donante.

### Cláusula informativa corta (Primera capa en formularios)
> *"Responsable: Asociación Cultural Atrapavientos (Demo). Finalidad: Gestión fiscal de su donación y emisión de certificado IRPF (Ley 49/2002 y Modelo 182). Legitimación: Obligación legal (Art. 6.1.c RGPD). Conservación: 4 años. Derechos: Puede consultar, exportar o suprimir sus datos desde el panel de gestión."*
> - `[ ]` *(Desmarcada por defecto)* He leído y acepto la Política de Privacidad orientativa para el tratamiento de mis datos fiscales.

---

## 2. Datos Personales Mínimos (Principio de Minimización — Art. 5.1.c RGPD)
De acuerdo con el principio de minimización del RGPD y las especificaciones técnicas del Modelo 182 de la AEAT, la aplicación **únicamente solicita los datos estrictamente imprescindibles** para la validez fiscal del certificado, evitando recoger datos excesivos (como teléfono, fecha de nacimiento o profesión):

1. **Identificación del donante:** Nombre y apellidos (persona física) o Razón social (persona jurídica/empresa).
2. **Identificación tributaria:** NIF, NIE o CIF válido para el cruce automático con el borrador de la Renta (casilla 723).
3. **Domicilio fiscal completo con Código Postal:** Imprescindible para determinar la comunidad autónoma de residencia habitual del contribuyente en el Modelo 182 (en Aragón: `50xxx` Zaragoza, `22xxx` Huesca, `44xxx` Teruel).
4. **Datos de la aportación:** Fecha exacta de efectividad, importe dinerario en euros (€) y forma de pago (transferencia, tarjeta, PayPal o Teaming).
5. **Correo electrónico (opcional):** Solo en caso de solicitar el envío digital del certificado o comunicaciones consentidas.

---

## 3. Diferencias Fiscales por CCAA: Aplicación Específica en Aragón
Al tener **Asociación Cultural Atrapavientos** su sede en Zaragoza (Aragón), la fiscalidad aplicable a los donantes residentes en Aragón se rige por la convivencia de la normativa estatal y autonómica:

### A. Deducción Estatal Aplicable (Ley 49/2002 — Régimen Común)
Aragón pertenece al régimen fiscal común (a diferencia de los regímenes forales de Navarra o País Vasco), por lo que a las donaciones realizadas a entidades acogidas a la Ley 49/2002 se les aplica la siguiente escala estatal:
- **Personas físicas (IRPF):**
  - **80 %** de deducción sobre los **primeros 250 €** donados en el ejercicio (ahorro máximo de 200 € en este tramo).
  - **40 %** sobre el importe que exceda de los 250 €.
  - **45 % por recurrencia:** Si el donante ha realizado aportaciones a la misma entidad en los **2 ejercicios inmediatamente anteriores** por un importe igual o superior cada año respecto al anterior, la deducción sobre el exceso de 250 € sube al **45 %**.
  - *Límite legal:* La base de deducción no puede superar el **10 % de la base liquidable** del contribuyente.
- **Personas jurídicas / Empresas (Impuesto sobre Sociedades):**
  - **40 %** de deducción general en cuota íntegra, o **50 %** si existe recurrencia en los 2 ejercicios anteriores (límite del 15 % de la base imponible).

### B. Particularidad del Tramo Autonómico de Aragón (Art. 110-6 TR Tributos Cedidos de Aragón)
- El Decreto Legislativo 1/2005 de Aragón establece una deducción autonómica adicional en el IRPF del **20 %** (con el límite del 10 % de la cuota íntegra autonómica, casilla 0546), **pero está restringida exclusivamente a donaciones con finalidad ecológica o de investigación y desarrollo científico y técnico (I+D+i)**.
- **Impacto en Atrapavientos:** Dado que Atrapavientos es una asociación cultural dedicada al fomento de la lectura y la escritura creativa, **en Aragón no se suma el tramo autonómico adicional del 20 %**, aplicándose únicamente la escala estatal de la Ley 49/2002 (80 % / 40 % / 45 %).

---

## 4. Requisitos Legales del Certificado IRPF (Artículo 24 de la Ley 49/2002)
Para que los certificados individuales y anuales emitidos por la aplicación tengan plena validez fiscal ante la AEAT, incorporan de forma obligatoria todos los elementos exigidos por el artículo 24 de la Ley 49/2002:

1. **Identificación de la entidad beneficiaria:** Denominación completa (*Asociación Cultural Atrapavientos*), NIF (`G99000001` - Demo) y domicilio fiscal (*Apartado de Correos 17, 50080 Zaragoza*).
2. **Identificación de la persona o entidad donante:** Nombre y apellidos o razón social, NIF/CIF completo y domicilio fiscal.
3. **Mención expresa de acogimiento:** Declaración explícita de que la entidad está incluida entre las reguladas en el **artículo 16 de la Ley 49/2002**, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.
4. **Fecha e importe exacto:** Día, mes y año de la donación e importe en euros (al tratarse de donaciones dinerarias).
5. **Destino estatutario:** Indicación de que la donación se destina íntegramente al cumplimiento de los fines de interés general propios de la entidad (fomento de la lectura, becas y talleres de escritura creativa).
6. **Carácter irrevocable:** Mención expresa al **carácter irrevocable de la donación**, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones.
7. **Forma de pago:** Acreditación del medio de entrega dineraria (transferencia bancaria, tarjeta, PayPal o domiciliación/Teaming).
8. **Lugar, fecha de expedición y firma:** Zaragoza, fecha de emisión del documento y firma/sello de la representación legal de la asociación.