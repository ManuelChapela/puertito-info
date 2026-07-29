# info-web-puertito

Proyecto base de El Puertito en Astro, con la identidad compartida con
`carta-web-puertito`: misma paleta, misma tipografía y mismo footer.

## Identidad

Los colores viven en [src/styles/tokens.css](src/styles/tokens.css):

| Variable | Valor | Uso |
| :-- | :-- | :-- |
| `--color-arena` | `#f1ece5` | fondo de página; texto sobre el footer |
| `--color-azul-oscuro` | `#142842` | texto principal; fondo del footer |
| `--color-azul-claro` | `#6e90c1` | texto secundario, avisos, iconos |
| `--color-borde` | `rgba(20, 40, 66, 0.15)` | separadores |

Tipografía: **Fraunces** (Google Fonts) para todo, y `cc-spills` para los
títulos de categoría. `cc-spills` no se sirve por web: donde no esté instalada
cae en Fraunces.

## Estructura

```text
src/
├── layouts/Base.astro       head, tipografías, body y footer
├── components/Footer.astro  franja de contacto a ancho completo
├── components/Logo.astro    logotipo recortado a su caja
├── styles/tokens.css        colores y medidas
├── styles/base.css          estilos de página globales
└── pages/index.astro        portada
```

Las páginas nuevas envuelven su contenido en `Base`, que ya pone el footer:

```astro
---
import Base from '../layouts/Base.astro';
---

<Base titulo="El Puertito · Reservas">
  <h1>Reservas</h1>
</Base>
```

## Comandos

| Comando | Acción |
| :-- | :-- |
| `npm install` | instala dependencias |
| `npm run dev` | servidor local en `localhost:4321` |
| `npm run build` | build de producción en `./dist/` |
| `npm run preview` | previsualiza el build |
