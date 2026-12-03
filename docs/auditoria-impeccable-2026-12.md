# Auditoría Impeccable — diciembre 2026

Auditoría **técnica** de calidad de interfaz (accesibilidad, performance, theming, responsive e integridad de implementación) sobre `atomiza-catalog`, con la skill Impeccable 4.13.1. No se modificó código de producto.

- Fecha: 2026-12-03
- Alcance: home, `/catalogo/decants/`, ficha `/producto/[slug]`, landing `/decants/[slug]`, `/quiz/`, `/tridentes/`, `/layering/`, `/notas/`, `/blog/`; componentes y estilos de `src/`.
- Viewports medidos: 320×568, 360×640, 390×844, 414×896, 768×1024, 1024×768, 1280×800, 1440×900.
- Evidencia: detector Impeccable (regex sobre 120 archivos + escaneo de URLs), axe-core 4.10.2 vía Playwright, medición de red/DOM/LCP/CLS sobre `dist` servido con `astro preview`, recorrido de teclado y flujos de carrito/checkout.
- Baseline: `npm test` 250/250 OK; `npm run lint` 0 errores, 0 warnings, 6 hints. Build del 2026-12-01.

## Veredicto de Implementation Integrity

**PASS.** La implementación expresa un sistema propio y coherente: tokens semánticos en `:root` (`src/styles/global.css`), primitivas compartidas (`Modal`, `Drawer`, `Button`, `Chip`, `Faq`), un solo layout, copy centralizado en `site.config.ts`, JSON-LD unificado con `jsonLd()`, 250 tests y deuda técnica documentada en `docs/MEJORAS.md`. Los únicos desvíos son duplicaciones ya conocidas y acotadas (`homeCardHtml()` replica el markup de `ProductCard`; `cart-ui.ts` arma HTML por strings con escape manual y tests de XSS).

## Audit Health Score

| # | Dimensión | Score | Hallazgo clave |
|---|-----------|-------|----------------|
| 1 | Accessibility | 3 | Slider dots de 8×8 px (WCAG 2.5.8 AA); resto de AA cumplido |
| 2 | Performance | 3 | Catálogo con DOM 1.283 y 184 KB de HTML; sin `srcset`; fetch de 92,7 KB de JSON en home |
| 3 | Theming | 4 | Sistema de tokens casi perfecto: 0 colores de paleta hardcodeados |
| 4 | Responsive Design | 3 | Sin overflow real en 320–1440; targets < 44 px en header/footer/carrito |
| 5 | Implementation Integrity | 4 | Sistema coherente; duplicaciones menores ya documentadas |
| **Total** | | **17/20** | **Good** |

## Executive Summary

- Score: **17/20 (Good)**.
- Hallazgos: **P0: 0 · P1: 1 · P2: 7 · P3: 3** (11 totales).
- Top 5:
  1. Slider dots de 8×8 px: falla WCAG 2.5.8 AA y axe lo marca `serious` (8 nodos en home mobile).
  2. Al abrir el carrito, el foco inicial cae en **“Vaciar pedido”**, un control destructivo.
  3. Texto funcional de 9–10 px: lema del logo, chips de filtro y etiquetas de layering (24 instancias).
  4. Targets táctiles de 29–40 px en header, footer, cantidades y acciones secundarias del modal.
  5. Barra de marcas en loop infinito sin pausa accesible por teclado (2.2.2 A, impacto bajo: es decorativa).
- Próximos pasos: `/impeccable adapt` (targets y carruseles), `/impeccable polish` (foco inicial, tamaños de texto, marquee), `/impeccable optimize` (DOM del catálogo, `srcset`, JSON de home).

## Detailed Findings

### P1 — Major

**[P1] Slider dots de 8×8 px**
- **Location**: `src/styles/global.css:471-485` (`.slider-dot`), usado por `SliderNav.astro` en home (propuesta, reseñas, pasos) y ficha.
- **Category**: Accessibility / Responsive.
- **Impact**: el control es imposible de acertar con el pulgar; axe reporta “insufficient size (8px by 8px)” y “safe clickable space has a diameter of 8px” en 8 nodos.
- **Standard**: WCAG 2.5.8 Target Size (Minimum), AA.
- **Recommendation**: mantener el punto visual de 8 px pero darle un área de impacto de 24×24 (padding en el botón o `::before` con `inset: -8px`), y subir el gap para que los círculos de 24 px no se solapen. El dot activo ya mide 24×8: unificar.
- **Suggested command**: `/impeccable adapt`.

### P2 — Minor

**[P2] Foco inicial en el control destructivo del carrito**
- **Location**: `src/components/ui/Drawer.astro:21-32` (el `<slot name="header">` va antes del botón cerrar) + `src/components/cart/CartDrawer.astro:11-20`.
- **Category**: Accessibility / Implementation Integrity.
- **Impact**: al abrir el carrito, `getFocusable(drawer)[0]` es “Vaciar pedido”; un Enter reflejo abre el diálogo de vaciado. Verificado en Chromium: `activeElement = BUTTON.cart-clear`.
- **Standard**: WCAG 2.4.3 Order of focus (recomendación de diseño, no violación formal).
- **Recommendation**: mover el botón cerrar antes del slot, o enfocar explícitamente el cierre (`data-drawer-close`) en `openDrawer()`.
- **Suggested command**: `/impeccable polish`.

**[P2] Marquee infinito sin pausa accesible**
- **Location**: `src/pages/index.astro:105` (`.brand-marquee`, `aria-hidden="true"`), `:563-604` (animación 36 s `linear infinite`).
- **Category**: Accessibility / Performance.
- **Impact**: contenido en movimiento automático durante más de 5 s, en paralelo con contenido; solo se pausa con `:hover` (no accesible por teclado). `prefers-reduced-motion` la apaga correctamente.
- **Standard**: WCAG 2.2.2 Pause, Stop, Hide (A, en sentido estricto; impacto bajo porque es decorativa y está oculta a lectores).
- **Recommendation**: agregar un botón de pausa visible o pausar también con `:focus-within` y al tocar; alternativa: convertirla en una fila estática con scroll nativo.
- **Suggested command**: `/impeccable polish`.

**[P2] Regiones scrolleables sin acceso por teclado**
- **Location**: `src/pages/index.astro:157-195` (`.value-prop-grid`) y `:209-226` (`.reviews-grid`); `src/styles/global.css:496-510` (`.carousel-track`).
- **Category**: Accessibility / Responsive.
- **Impact**: axe `scrollable-region-focusable` (`serious`) en home mobile: 2 regiones. Mitigado por los botones prev/next de `SliderNav` (44×44), pero el contenido no se puede desplazar con flechas desde la región.
- **Standard**: WCAG 2.1.1 Keyboard (funcionalidad cubierta por los controles; buena práctica pendiente).
- **Recommendation**: `tabindex="0"` + `role="group"` con `aria-label` en el track, o `overflow: visible` cuando el contenido quepa.
- **Suggested command**: `/impeccable adapt`.

**[P2] Texto funcional de 9–10 px**
- **Location**: `Header.astro:255-276` (`.logo-lema` 10 px, 9 px en mobile); `Filters.astro:94-100` (chips 10 px); `layering/index.astro` (`.ly-role-tag`, `.ly-meter-label`, `.ly-order-tag`, 10 px, 24 instancias).
- **Category**: Accessibility / Typography.
- **Impact**: el lema del logo y las etiquetas de estado/rol se leen mal en pantallas densas y con zoom; el detector los marca bajo el piso de 11 px.
- **Standard**: sin mínimo WCAG absoluto; criterio de calidad Impeccable.
- **Recommendation**: subir el piso a 11–12 px manteniendo el tracking; en los chips de filtro mobile usar 11 px y reducir letter-spacing para que sigan entrando en la tira.
- **Suggested command**: `/impeccable typeset`.

**[P2] Targets táctiles por debajo de 44 px**
- **Location**: `.header-catalogo-btn` y `.header-quiz-btn` 40 px (`Header.astro:350,386`); `.footer-nav-link` 29–35 px (`Footer.astro`); `.quantity-btn` 30×38 y `.cart-item-remove` 36×36 (`CartDrawer.astro:522,573`); botones secundarios del modal 141×38 / 180×38.
- **Category**: Responsive / Accessibility.
- **Impact**: cumplen el mínimo AA de 24×24, pero quedan lejos del estándar de 44×44 que la auditoría exige para uso con pulgar.
- **Standard**: WCAG 2.5.8 AA cumplido; criterio de calidad Impeccable.
- **Recommendation**: llevar a 44 px de alto los links del footer y los botones del header; en carrito, 44×44 para +/- y eliminar; en el modal, `min-height: 44px` en acciones secundarias.
- **Suggested command**: `/impeccable adapt`.

**[P2] `transition: all` y blur fijo en el header**
- **Location**: 23 declaraciones `transition: all` (p. ej. `.header` 219, `.filter-chip` 53, `.product-card` 528, `.header-social-btn` 313); `Header.astro:216-217` `backdrop-filter: blur(20px)` sobre un header fijo.
- **Category**: Performance.
- **Impact**: `all` anima también propiedades de layout y puede disparar repintados; el blur de 20 px sobre contenido que scrollea es costoso en móviles de gama baja.
- **Standard**: buena práctica de rendimiento.
- **Recommendation**: enumerar solo las propiedades animadas (color, background-color, border-color, transform, opacity) y bajar el blur a 8–12 px o desactivarlo en `max-width: 640px`.
- **Suggested command**: `/impeccable optimize`.

**[P2] Peso del catálogo y del fetch de la home**
- **Location**: `dist/catalogo/decants/index.html` 184 KB (17,7 KB gzip), DOM 1.283 nodos; `src/utils/home-random.ts:92-129` descarga `data/perfumes.json` (92,7 KB / 12,8 KB gzip) en la primera visita; imágenes sin `srcset` (31 KB AVIF para un slot de ~250 px).
- **Category**: Performance.
- **Impact**: el listado tarda más en parsear y pintar en celulares; la home paga un fetch que solo sirve para sortear 4 cards; las cards descargan imágenes más grandes que su slot.
- **Standard**: Core Web Vitals (DOM > 1.400 en `/layering/`: 1.444).
- **Recommendation**: paginar o virtualizar el catálogo (o `content-visibility: auto` en las cards), generar `srcset/sizes` para las imágenes de card, y mover el sorteo de la home a un endpoint build-time o a un `<template>` con datos mínimos.
- **Suggested command**: `/impeccable optimize`.

### P3 — Polish

**[P3] Tokens sin uso y literales de tipografía**
- **Location**: `global.css` (`--font-headline-lg-mobile-line-height/tracking/weight` sin consumidores); 52 `font-size: Npx` literales fuera de tokens (14 en `layering/index.astro`, 7 en `OrderModal.astro`, 5 en `Header.astro`); `decants/index.astro:13` importa `buildHubCountTextWithCasa` sin usar; `layering/index.astro:1175` usa `document.execCommand('copy')` deprecado.
- **Category**: Implementation Integrity / Theming.
- **Impact**: drift lento del sistema y hints de lint.
- **Recommendation**: borrar los 3 tokens muertos, migrar los literales a la escala y reemplazar `execCommand` por `navigator.clipboard.writeText`.
- **Suggested command**: `/impeccable polish`.

**[P3] Carrito vacío conserva “Vaciar” y su confirmación**
- **Location**: `CartDrawer.astro:13-19` y `cart-ui.ts:16-28`.
- **Category**: Implementation Integrity / UX.
- **Impact**: con el carrito vacío se puede abrir el modal “¿Vaciar todo tu pedido?” sin nada que vaciar; verificado en el recorrido de foco (el botón sigue en el tab order).
- **Recommendation**: ocultar `[data-clear-cart]` cuando `cart.items.length === 0` (o deshabilitarlo con `aria-disabled`).
- **Suggested command**: `/impeccable polish`.

**[P3] Semántica menor de navegación**
- **Location**: `Header.astro:37-40` sin `aria-current="page"`; breadcrumbs de `decants/[slug].astro:70-72`, `blog/[slug].astro`, `notas/[nota].astro` son `<p>` con links en vez de `<nav aria-label="Breadcrumb">`.
- **Category**: Accessibility / Implementation Integrity.
- **Impact**: los lectores no anuncian la página actual ni la miga como navegación.
- **Recommendation**: agregar `aria-current` condicional y envolver las migas en `<nav>`.
- **Suggested command**: `/impeccable polish`.

## Patterns & Systemic Issues

- **Targets menores a 44 px en controles secundarios**: header, footer, cantidades del carrito y acciones del modal repiten el patrón; solo los CTA principales llegan a 44/48/52 px.
- **Micro-tipografía decorativa de 9–10 px**: lema del logo, chips de filtro y etiquetas de layering; la escala declara 12 px (`--font-label-sm-size`) pero se pisa con literales.
- **Carruseles mobile**: el patrón `carousel-track` + `SliderNav` se repite en 3 secciones de la home; los dots chicos y las regiones no focusables se replican con él.
- **Peso de HTML por listado**: el catálogo renderiza 83 cards SSR (184 KB); el hub de decants pesa 147 KB. El patrón escala mal con el stock.
- **Duplicación de markup de card**: `ProductCard.astro` y `homeCardHtml()` deben mantenerse sincronizados a mano (deuda ya documentada).

## Positive Findings

- **Contraste**: todos los pares medidos pasan AA y casi todos AAA — body 14,3:1; lema 10,9:1; precio 9,6:1; chips 7,7–8,7:1; botón primario 7,7:1 y su hover 5,3:1; error 5,5:1; texto sobre foto blanca 18,5:1.
- **Teclado**: 12 paradas de tab con outline visible (2–3 px), skip link funcional, focus trap correcto en drawer y modal, `Escape` cierra solo el modal superior y devuelve el foco al disparador, `aria-expanded` del menú sincronizado.
- **Formulario de pedido**: labels reales, `required`, `aria-describedby`, error `role="alert"`, `aria-invalid` y foco al primer campo inválido; radios de entrega/pago con label de 166×44.
- **Semántica**: un solo `h1` por página, `main` único, `lang="es-AR"`, `alt` en el 100% de las imágenes, `aria-hidden` en iconografía decorativa, `aria-live` en progreso y resultado del quiz, radiogroup del quiz con flechas.
- **Estabilidad visual**: CLS 0 en las 5 páginas medidas; imágenes con `width/height` (87/87 en catálogo) y AVIF; fuente variable self-hosted de 32 KB con `preload` y `font-display: swap`.
- **Integridad**: 250 tests verdes, `astro check` limpio, JSON-LD por página, reseñas reales de Google documentadas como tales, copy que aclara “inspirado en” y no reclama ser el original.
- **Disciplina de theming**: solo 5 colores literales en todo `src/` y todos son sombras/`theme-color`, no paleta.

## Recommended Actions

1. **[P1] `/impeccable adapt`**: área de impacto 24×24 para los slider dots (mantener el punto de 8 px) y targets de 44 px en header, footer y carrito.
2. **[P2] `/impeccable polish`**: foco inicial del carrito al botón cerrar; pausa accesible del marquee; ocultar “Vaciar” con carrito vacío; `aria-current` y breadcrumbs semánticos.
3. **[P2] `/impeccable typeset`**: subir el piso de micro-texto a 11–12 px (logo, chips, etiquetas de layering) y migrar literales a la escala.
4. **[P2] `/impeccable optimize`**: `content-visibility`/paginación del catálogo, `srcset` de cards, aligerar el sorteo de la home y el blur del header.
5. **[P3] `/impeccable polish`**: limpiar tokens muertos, import sin uso y `execCommand`.

## Correcciones aplicadas (2026-12-03)

Se ejecutaron las correcciones de la auditoría. Verificación posterior: `npm test` 250/250, `npm run lint` 0 errores/0 warnings (5 hints preexistentes), `npm run build` 200 páginas, `npm run size` 38 OK, **E2E chromium 74 passed + 1 skip**. Re-escaneo axe-core (5 páginas × desktop/mobile): **10/10 limpio**; detector sin `undersized-ui-text` ni `marquee`; CLS 0. Score estimado post-fix: **19/20** (queda deuda de performance de imágenes y peso del catálogo).

> Nota E2E: en WebKit queda 1 fallo de redondeo subpíxel preexistente (`43.9998 px` vs `>= 44` en los chips de entrega/pago) y timeouts intermitentes de `networkidle`; el CSS de esos chips no se tocó en esta tanda. El target de CI (chromium) pasa completo.

| Hallazgo | Corrección | Evidencia post-fix |
|---|---|---|
| P1 dots 8×8 | `.slider-dot` 24×24 con punto visual de 8 px (`::before`); gap mantiene círculos sin solape | Todos los dots miden 24×24; axe `target-size` desaparece (10/10 escaneos limpios) |
| P2 foco en “Vaciar” | `Drawer.openDrawer()` enfoca `[data-drawer-close]` | Con carrito vacío el foco cae en `.drawer-close`; “Vaciar” además queda `hidden` |
| P2 marquee sin pausa | Botón de pausa 44×44 (`aria-pressed`, label dinámico) + `animation-play-state`; se oculta con reduced-motion | Click → `aria-pressed="true"`, `animationPlayState: paused`; segundo click reanuda |
| P2 carruseles no focusables | `tabindex="0"` agregado por `slider.ts` solo cuando el track desborda; `role="group"` + label | Mobile: 3 tracks con tabindex; desktop: sin tabindex; axe `scrollable-region-focusable` limpio |
| P2 micro-texto 9–10 px | Lema del logo, chips de filtro, tags de layering, stepper, tags del hub y nota del carrito a 11 px | Detector: `undersized-ui-text` desaparece de home/catálogo/ficha/layering |
| P2 targets < 44 px | Header 44, logo 44, footer nav 44, cantidades/eliminar 44, acciones secundarias del modal 44, skip link 44, CTA home 44 | Medición: 44×44 en todos; restan <24 solo links de texto (excepción inline) |
| P2 `transition: all` | 21 declaraciones reemplazadas por lista explícita (background, border, color, opacity, transform, box-shadow) | `grep "transition: all"` = 0 |
| P2 blur del header | `blur(20px)` → `12px`; `8px` en ≤640 px | — |
| P2 peso del catálogo | `content-visibility: auto` + `contain-intrinsic-size` en `.product-card` | CLS 0 en home/catálogo/layering; DOM sin cambios (1.283) |
| P2 autoplay en táctil (detectado durante la ejecución) | El autoplay de sliders corre solo con `(hover: hover) and (pointer: fine)` | Tests de slider actualizados; en móvil no auto-avanza (2.2.2) |
| P3 carrito vacío | “Vaciar” se oculta sin items (`hidden` + `[hidden]{display:none}`) | Tab order del carrito vacío: solo cerrar + “Ver catálogo” |
| P3 `aria-current` / migas | `aria-current="page"` en nav desktop/mobile; migas de notas, familias y decants ahora `<nav aria-label="Migas de pan">` | HTML construido: catálogo con 3 `aria-current`; notas con nav de migas |
| P3 tokens/import | 3 tokens mobile sin uso eliminados; import duplicado de `buildHubCountTextWithCasa` fuera | `astro check`: hints 6 → 5 |

**Pendiente deliberado**

- `overused-font` (Montserrat): es la identidad de marca; cambiarla no es una corrección técnica.
- `srcset/sizes` de imágenes: requiere pipeline de variantes (sharp) y presupuesto de build; no se tocó para no arriesgar el deploy.
- Pool liviano para el sorteo de la home: requiere cambiar el contrato de `home-random.ts` y su cobertura; queda como mejora medida.
- `document.execCommand('copy')`: se conserva como fallback real para navegadores sin Clipboard API; el hint de deprecación es esperado.

## Ronda 2 — simetría y full responsive (2026-12-03)

Pasada de ajuste visual sobre lo anterior, sin cambios de identidad (paleta, Montserrat, radios y jerarquía intactos).

| Zona | Ajuste |
|---|---|
| Carrito 320–390 | Título en 1 línea (20px y “Vaciar” icon-only ≤380); marca completa (11px) y nombre a 2 líneas; controles apilados en 2ª fila ≤360 |
| Footer | Links en grilla 2×3 y legales 2×2 a ≤360 (antes 2+1+1+2); reserva de 80px a la derecha para el FAB en ≥768 y 56px abajo en mobile |
| Marquee | Máscara de degradado en ambos bordes + fondo opaco del botón de pausa |
| Slider dots | Mismo tamaño (8px) para activo e inactivos; el activo se marca con color + halo (espaciado parejo) |
| Toolbar catálogo | Fila única recién en ≥1024; entre 768 y 1023 filtros arriba y búsqueda+orden abajo |
| Stepper del pedido | Línea de 16.6667% a 83.3333%: conecta los centros de los pasos 1–3 sin sobresalir |
| Cookies mobile | Layout apilado con acciones en fila; el FAB se oculta mientras el banner está visible |
| Títulos | `.page-title` fluido 28→64 entre 769 y 1200; medida de los H1 de familia/inspiración/nota 720→960px |
| Ritmo vertical | `--spacing-stack-lg` clamp(48px, 10vw, 80px); `--spacing-stack-md` clamp(24px, 5vw, 40px) |

Verificación: sin overflow horizontal en 320/360/390/480/640/768/820/1024/1200/1280/1440; axe-core 12/12 escaneos limpios; 250 unit tests; lint 0 errores; build 200 páginas; E2E chromium 74 passed + 1 skip; CLS 0. Galería de comparación fuera del repo: `visual-review-v2/`.

