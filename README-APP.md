# Gestión de donaciones · Asociación Cultural Atrapavientos (Entorno Demo)

Aplicación React + Vite, 100 % frontend. Todos los datos son sintéticos y se guardan en `localStorage`.

## Arranque

```
npm install
npm run dev       # desarrollo
npm test          # pruebas (Vitest, fast-check, axe)
npm run build     # compilación estática en dist/
```

## Lista de comprobación de accesibilidad y responsive (manual)

- [ ] Todo es operable solo con teclado y el foco visible se distingue en cada control.
- [ ] Las pestañas responden a flechas, Inicio y Fin.
- [ ] Los modales atrapan el foco, se cierran con Escape y devuelven el foco al botón que los abrió.
- [ ] El modo de alto contraste mantiene un contraste mínimo de 4,5:1 en texto.
- [ ] A 320 px de ancho no hay scroll horizontal.
- [ ] Por debajo de 640 px las tablas se muestran como tarjetas con etiqueta en cada dato.
- [ ] Botones, pestañas y enlaces de acción miden al menos 44 × 44 px.
- [ ] Con zoom del 200 % no se pierde contenido ni funcionalidad.
- [ ] Un lector de pantalla anuncia confirmaciones y errores (región `aria-live`).
