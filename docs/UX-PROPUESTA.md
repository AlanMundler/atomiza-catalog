# ATOMIZA — Propuesta UX/UI v3 (diciembre 2026)

> **Estado (30/11/2026):** las propuestas de este documento se implementaron en cuatro entregas y luego se **revirtieron a pedido del dueño**. El sitio volvió a la UX previa. Este archivo queda como análisis de referencia para retomar por partes.

Auditoría de seguimiento sobre el sitio actual (build 30/11, `dist` servido en local). Método: Playwright en **375×812** y 1440×900 con capturas y mediciones (los scripts de medición fueron temporales y no se versionan; las cifras quedan en este documento) + lectura de los componentes. Las dos auditorías previas (`docs/ux-auditoria-2026-11.md`, `docs/ux-auditoria-2026-11-v2.md`) ya se implementaron en gran parte: **portada del catálogo muerta, ancla honesta, modal con chips simétricos, trust + reseñas en ficha, H1 responsive (`.page-title`), FAB que cede ante CTAs, chip SIN STOCK + "Avisame cuando reponga", buscador 44 px, rotación de promos, layering rediseñado, progreso de tridente en el carrito**. Todo eso está bien y no se repite acá.

Lo que sigue es lo que **todavía duele** medido sobre el sitio de hoy.

## 0. Estado de implementación (30/11/2026)

| Paso | Estado | Commit |
|---|---|---|
| 1. Quick wins + a11y (§5, §7) | **Publicado** | `39d574c` |
| 2. Buybox ficha + modal + drawer (§3.1-3.3 + §2.1/§2.2/§2.4) | **Publicado** | `b9ee907` |
| 3A. Home merchandizada + catálogo (§3.4, §4, §2.5-2.7) | **Publicado** | `43244c2` |
| 3B. Blog, quiz 3 resultados, menú móvil, orden en familias/notas, layering (§3.7, §6-D, §3.10, §2.8) | **Publicado** | ver `git log` |

Decisiones tomadas durante la implementación:

- **Relacionados conserva el orden por relevancia** (no por stock). El simil más parecido va primero; la disponibilidad se señaliza con chip y la ficha sin stock tiene recuperación. El orden por stock aplica a los listados: catálogo, familias y notas.
- **Sticky-buy de la ficha**: se mantiene, pero aparece solo cuando el CTA del buybox sale de pantalla (nunca dos "Agregar" visibles).
- **Selector de orden**: implementado en el catálogo (Relevancia, Precio ↑/↓, Nombre, Novedades y Popularidad). `addedAt` se backfilleó desde el historial de git y `fragranticaVotes` se extrajo de Fragrantica (76/77; falta `rouat-ajial`, que no tiene ficha).
- **`/envios/`**: pendiente de un dato del dueño (rango de costo y tiempo real del Uber). No se publican cifras sin confirmar.
- **Línea "≈ X pumpidas" del decant**: pendiente del mismo dato (rendimiento real del decant de 5 ml).

## 1. Verdicto en 3 líneas

- **Funciona:** el funnel corto (home → catálogo → ficha → drawer → modal: 5 taps hasta WhatsApp), el catálogo con quick-add, el hub original→dupe, layering (la página nueva vende: par con precio y CTA arriba del fold) y un modal con un solo primario y chips claros.
- **Duele:** la ficha sigue abriendo con la foto y entierra la decisión (el "Agregar" real está a 1.900 px; la recuperación sin stock a 1.800 px); la home no muestra un producto hasta pasar **1,07 pantallas**; el drawer tiene 267 px de vacío donde iría la sugerencia que sube el ticket; el modal esconde el total legible y corta su propio CTA.
- **Haría primero:** el buybox de la ficha (propuesta #1 de v1, sigue pendiente y hoy es el cuello de botella de todo el funnel), luego resumen + CTA fijo en modal y drawer, después home merchandizada.

## 2. Qué sacar

| # | Elemento | Dónde | Por qué molesta | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|---|---|---|
| 1 | Bloque "¿Dudas comunes?" (3 preguntas) | Ficha, debajo del CTA (`ProductDetail.astro` `.product-faq`) | Responde cosas que ya dijeron la trust strip y el FAQ de la home; empuja las reseñas y los relacionados 1 pantalla más abajo en la página más larga del sitio (primera related card en y≈3.400–3.950 en 375) | Medio | Bajo | Bajo (dejar 1 link "Ver preguntas frecuentes") |
| 2 | Stepper "1 Carrito · 2 Datos · 3 Enviar" | Modal de pedido (`OrderModal.astro`) | Promete un funnel de 3 pasos que no existe (son 2 pantallas); ocupa 90 px vitales en un modal que ya scrollea; con el nombre truncado del drawer encima confunde el dialecto carrito/pedido | Bajo-medio | Bajo | Bajo |
| 3 | Card "El tridente viaja junto" | `/envios/` (3ª card) | El que está leyendo envíos quiere costo y zonas, no la promo (que ya ve en la tira, el nudge del carrito, la ficha y `/tridentes/`); el tridente ya tiene **6 superficies**: strip, modal de promo, página, CTA de ficha, nudge de carrito, FAQ de home | Bajo-medio | Bajo | Bajo |
| 4 | Precio unitario duplicado en el item del carrito | Drawer: `$6.000` al lado del chip 5ML **y** el total de línea `$6.000` (mismo número dos veces con qty 1) | Densidad de ruido en la pantalla de mayor intención; con cantidad 1 el unitario no aporta | Bajo | Bajo | Bajo (mostrar unitario solo con qty > 1) |
| 5 | Segunda fila de links del hero: "¿No sabés por dónde empezar? Descubrí tu perfume o Elegí 3. Pagá menos." | Home | Dos links de 19 px de alto compitiendo con el "VER CATÁLOGO" que está 30 px arriba; en 375 empuja el contenido real fuera del pliegue y nadie los elige con ese peso visual | Medio | Bajo | Bajo (el quiz ya tiene su CTA en el FAQ y el footer; dejar 1 link, no 2) |
| 6 | Sección "Por qué elegir ΛTOMIZΛ" (3 cards con ícono + carrusel) | Home | Dice en 3 cards exactamente lo que repiten la tira de marcas (marquee), el trust strip y el FAQ; son 3 swipe más que nadie hace (los `slider-dot` miden 8×8 px — casi innaproteables) | Medio | Medio | Bajo (la autenticidad queda mejor como línea de trust bajo el hero) |
| 7 | Marquee de marcas en mobile | Home ≤767 px | En desktop aporta textura; en 375 son 60 px decorativos entre el hero y el primer producto; con el item 5 (hero-alt) adentro del pliegue | Bajo | Bajo | Bajo (ocultar en mobile, conservar en desktop) |
| 8 | Doble CTA grande apilado del combo destacado | `/layering/` hero ("PROBÁ TU COMBINACIÓN" + "PROBALOS JUNTOS") | Dos botones grandes a la altura del fold con verbos casi idénticos y destinos distintos (scrollear al combinador vs. agregar al carrito); en el mejor above-the-fold del sitio, el empate resta | Bajo-medio | Bajo | Bajo (primario "Agregar los dos", el otro como link) |

## 3. Qué poner

| # | Elemento | Dónde | Problema que resuelve | Impacto | Esfuerzo | Riesgo |
|---|---|---|---|---|---|---|
| 1 | **Buybox arriba del fold**: marca + nombre + precio 24–28 px + selector de talle con precio y stock lado a lado + CTA único + trust de 1 línea | Ficha (`ProductDetail.astro`), galería pasa abajo | La decisión hoy está en y≈1.473 (selector) / 1.903 (Agregar) en 375 — casi 2 pantallas abajo; con el sticky-bar actual el usuario ve "Lattafa Perfumes H… AGREGAR" truncado pero no puede elegir talle sin scrollear. Es la propuesta #1 de v1, sigue pendiente y es la más cara de saltear. Con buybox, el botón "Avisame cuando reponga" de las fichas sin stock (hoy en y=1.803) también sube al primer pixel | **Alto** | Medio | Medio (cambio estructural de la ficha; validar contra la versión actual) |
| 2 | **Resumen legible del pedido** ("2 decants · $12.000 − $2.000 = $10.000") arriba de Entrega + **CTA fijo abajo** del modal | Modal | El v2 lo pidió (#7) y sigue: para revisar qué estás pidiendo hay que abrir un textarea crudo; en 375 el botón "Enviar por WhatsApp" queda clavado en el borde inferior con pista de scroll cero | Alto | Bajo | Bajo |
| 3 | **Drawer como vidriera**: 2 mini-cards quick-add "Completá tu tridente" + "Armar pedido" pegado al fondo | Drawer (`cart-ui.ts`) | Medido: con 2 items quedan **267 px de drawer vacío** abajo del CTA; el nudge actual solo lleva al catálogo (sale del funnel en el punto de mayor intención). v2 N6 pendiente | Alto (AOV) | Medio | Bajo |
| 4 | **Precio de la card a 16 px** (hoy 12 px, mayúscula, dorado) y **orden del listado** (en stock → poco → sin stock; selector simple: novedad/precio) | `/catalogo/decants/`, `/catalogo/frascos/`, relacionados, notas, familias | El dato que decide (precio) es el más chico de la card; no hay orden por stock: en frascos, los $80.000 sin stock se mezclan con los disponibles. v1 #8 / v2 N9 pendientes | Medio-alto | Bajo-medio | Bajo |
| 5 | **Empty search con salida comercial**: "No encontramos ese aroma" (voseo, como el hub) + "Limpiar búsqueda" + "¿Buscás uno que no está? Pedilo por WhatsApp →" con el query pre-armado + quiz | `/catalogo/decants/?search=…` sin resultados | Sigue el copy tuteado ("Intenta ajustar…") y la única salida es un botón genérico; el que buscó "solana" es un lead warm que hoy rebota. En 375 además el H2 roto "NO SE / ENCONTRARON / PERFUMES" se lo come el cookie banner. v2 N5 pendiente | Medio | Bajo | Bajo |
| 6 | **Una línea que traduce los 5 ml** al costado del selector: "≈ 60 pumpidas: una semana de uso diario" | Ficha, dentro del buybox | El público primerizo no sabe qué alcanza un decant; hoy solo el FAQ de la home lo dice (y ahí no está la duda). Cifra real del dato: la que confirme el dueño | Medio | Bajo | Bajo (no inventar: verificar la equivalencia antes de publicar) |
| 7 | Blog que vende: relacionados como **mini-cards con foto + precio** link a la ficha, CTA "Ver catálogo" en índice y medio-post | `/blog/` | v2 N4 a medias: los chips ahora linkan a la landing de inspiración (mejor), pero sin foto/precio siguen siendo texto plano y el post no tiene un camino corto a comprar sin chatear | Medio | Medio | Bajo |
| 8 | Notas/familias: **sacar el "VER CATÁLOGO" primario del hero de nota** (está encima de su propia grilla de 40 cards) + orden por stock | `/notas/<nota>/` | v2 #6 pendiente; en 375 el producto arranca en y=535 recién por el CTA de más | Medio | Bajo | Bajo |
| 9 | `/envios/`: **rango de costo y tiempo del Uber** ("$3.000–$6.000 según zona, 30–60 min" con datos reales) y zonas explícitas | `/envios/` | v2 N10 pendiente; "El costo y los tiempos dependen del destino" genera exactamente la pregunta que se quiere evitar en el chat | Medio | Bajo | Bajo |
| 10 | Menú móvil: entradas **"Guías" y "Por nota"** | `Header.astro` mobile drawer | N8 pendiente: hoy el drawer tiene Inicio/Catálogo/Tridente/Layering/Quiz; blog y notas solo se alcanzan por footer | Bajo-medio | Bajo | Bajo |

## 4. Qué reordenar / simplificar (sin agregar cosas)

**Home (375)** — primera card medida en **y=870 (1,07 pantallas)**; en desktop igual: hero 100 % texto (v2 #12 sigue). Orden propuesto:

1. Hero en 2 renglones con el precio dentro del titular visible ("Decants de 5 ml desde $6.000" como línea de trust, no como párrafo aparte) + CTA único "Ver catálogo".
2. **Carrilla de 4–6 cards con quick-add** (la que ya existe, subir a la posición 2).
3. Trust en una línea (5.0 Google · frascos originales · entrega en Córdoba) — reemplaza a "Por qué elegir ΛTOMIZΛ".
4. Reseñas (2 visibles, no carrusel con dots de 8 px).
5. Aroma famoso (la banda actual, con 3 cards inline en desktop para llenar los ~500 px de vacío entre el texto y el CTA).
6. FAQ. "Cómo comprar" adentro del FAQ o afuera (sección 2).

**Ficha (375)** — estado actual: foto → brand → descripción → notas → selector → stock → CTAs → ancla → trust → tridente → FAQ → reseñas → sticky-bar → relacionados. Orden propuesto: **buybox (brand + nombre + notas cortas + selector + precio + CTA + trust) → galería → ancla decant↔frasco → tridente → reseñas → relacionados → cierre con 1 link al FAQ global**. La descripción larga puede colapsarse en 2 líneas + "leer más".

**Catálogo** — hoy: tabs → H1 → subtítulo → toolbar sticky → contador → grilla (primera card en y=458). Unificar tabs + título + regla en **una barra sticky de 2 renglones**: `[DECANTS | FRASCOS] · "76 disponibles · desde $6.000 · 3 = $2.000 menos"`; filtros y buscador en una sola línea sticky debajo. Recorte de ~150 px antes de la primera card.

**Labels y microcopy:**
- Unificar **pedido**: el drawer se llama "Tu pedido" pero su `aria-label` dice "Carrito de compras", el stepper dice "Carrito", el menú móvil "Ver carrito", el quiz "Agregar al carrito". Elegir "pedido" en todo (o "carrito" en todo), con el mismo criterio que ya se aplicó al CTA "Armar pedido".
- Voseo parejo: quedan "Intenta ajustar…" (`ProductGrid`), "Agrega decants desde el catálogo" (`cart-ui.ts`), "Elige" no aparece pero "Probalo" en meta de notas convive con "Probá" en el hero de nota.
- Ficha sin stock: el botón dice "Avisame cuando reponga" y al lado coexiste "Consultar por WhatsApp" con el mismo peso; cuando no hay stock el aviso debería ser el único primario y el otro link discreto.
- Error del modal: pasar del bloque rojo sólido (borde dorado/texto rojo sobre rojo, v2 #11) al patrón del resto de los avisos: borde izquierdo `--color-error` sobre `surface-container-high`.

## 5. Quick wins (una pasada, sin tocar la identidad)

1. **`.product-card-price` y `.hub-card-price`: 12 → 16 px** y peso 600 (una regla en `global.css` + `decants/index.astro`). El dato de decisión deja de ser el más chico.
2. **`.order-summary-note` 10 → 13 px** y `.stepper-label`/`.casa-chip-n` (10 px) a 11–12 con peso; los tres son ilegibles en un celu al sol.
3. **Copy** (3 strings): "Intenta ajustar…" → "Probá con otro nombre o acortá la búsqueda"; "NO SE ENCONTRARON PERFUMES" → "No encontramos ese aroma"; "Agrega decants desde el catálogo" → "Todavía no elegiste ningún decant". Todo en voseo y sin gritar en mayúsculas.
4. **Targets a 44 px**: `.quantity-btn` (30×38) y `.cart-item-remove` (36×36) en el drawer — hay aire de sobra; `.slider-dot` (8×8) recibir un hit-area de 44 invisible (`padding` + box de background chico); `.footer-nav-link`/`.footer-legal-link` (35/30 h) con `min-height:44`; los secundarios del modal (38 h) a 44.
5. **Bordes al token del sistema**: `.product-card` y `.shipping-card` usan `--color-on-surface` (casi blanco, #e3e2e2) en vez de `--color-outline-variant` — el hallazgo v1 #10 sigue vivo en la card global y en envíos; cambiar el token mantiene el borde pero baja el contraste a lo aprobado.
6. **Modal**: 2 líneas de resumen legible + sticky-bottom del CTA dentro del `dialog` (mismo patrón del sticky-buy de la ficha; no es el "qué poner 2" completo, es su versión mínima).
7. **Cookie banner vs sticky-buy**: medido — en una ficha mobile con stock, el banner (top y=691) **solapa** la barra de compra (top y=735): los primeros visitantes ven el CTA tapado y entre banner + barra + FAB se comen ~35 % del viewport. Con `body:has([data-sticky-buy])` mover el banner arriba de la barra (`bottom: calc(sticky-height + safe-area)`).
8. **Nota hero**: borrar el botón "VER CATÁLOGO" primario de `/notas/<nota>/` (N9, 2 líneas).

## 6. Apuestas más grandes

| Apuesta | Qué es | Costo | Beneficio esperado | Cómo se valida |
|---|---|---|---|---|
| **A. Buybox en la ficha** (la #1 de v1 que sigue esperando) | Reordenar `ProductDetail` para que la decisión (precio/talle/CTA/trust/aviso de stock) quepa en la primera pantalla de 375; galería y descripción después | 1 semana con sus tests | La métrica `view_item → add_to_cart` es la bisagra del funnel; hoy hay que scrollear 2 pantallas para decidir. También arregla la recuperación sin stock (botón al primer pixel) | A/B por tráfico: PDP→add_to_cart, profundidad de scroll en ficha, taps hasta agregar |
| **B. Home merchandizada, desktop primero** (v1 #4 + v2 #12) | Hero corto en 2 columnas (texto + foto de frascos), el carrusel de cards con quick-add dentro del pliegue en 375 y 1440 | 1–2 semanas | Home → PDP: primera card hoy a 1,07 pantallas; el objetivo es ≤0,7. Rebote de entradas frías (IG/SEO) | `home → select_item`, rebote por fuente, primera card en y (mismo script de esta auditoría) |
| **C. Drawer + carrito vidriera con tridente calculado** | Mini-cards quick-add "completá tu tridente" en los 267 px vacíos, resumen humano y progreso en la barra de acciones | ~1 semana | Es la pantalla con más intención del sitio; mueve AOV directo (% de pedidos ≥3 decants) | `view_cart → begin_checkout`, % pedidos con ≥3 ítems, GA4 ya tiene los eventos |
| **D. Content que vende: blog + quiz** | Relacionados del post como mini-cards con precio a la ficha; quiz con 3 resultados y add directo (v1 #9 sigue pendiente: hoy da 1 sola card con 2 botones grandes) | 1–2 semanas | Blog hoy es puerta de sentido único; quiz → resultado sin opción B pierde el match | `blog → view_item`, `quiz_complete → add_to_cart` |

## 7. Checklist de accesibilidad y mobile (problemas concretos, medidos en 375×812)

**Targets < 44 px** (todos medidos esta pasada):
- `button.quantity-btn` — 30×38 (drawer)
- `button.cart-item-remove` — 36×36 (drawer)
- `button.cart-clear` ("Vaciar") — 92×32 (drawer header; destructivo, pero es el único affordance con 10 px de nota al lado)
- `button.slider-dot` — **8×8** (home: reseñas, pasos, value-prop) → hit-area invisible de 44
- `a.footer-nav-link` — h 35 · `a.footer-legal-link` — h 30
- `button.btn--alt` (Instagram / Copiar mensaje del modal) — h 38
- `a.trident-nudge` — h 38 (drawer)
- `a.home-perfumes-cta` — 180×26 · links inline del hero (`.hero-alt a`, `.aroma-band-alt`, `.step-link`) — h 19: como link de texto pasa, pero son CTA y merecen padding
- `a.cookie-banner-link` ("Ver privacidad") — h 15–16

**Tipografía ilegible o dudosa (≤12 px sobre fondo oscuro):**
- `.order-summary-note` 10 px · `.stepper-label` 10–11 px · `.casa-chip-n` 10 px · `.logo-lema` 9 px (decorativo, aceptable) · `.hub-bottle-tag` 9 px (sobre foto blanca, legible pero frágil) · `.product-card-price` 12 px para el dato que decide (ver quick win 1)

**Contraste:**
- `p.form-error` del modal: texto `--color-error` sobre `--color-error-container` (rojo sobre rojo, captura `v3-modal-error-m.png`) — límite y rompe el sistema negro+dorado; migrar al patrón borde-izquierdo.

**Solapes / layout en mobile:**
- **Cookie banner sobre la sticky-buy bar** en fichas con stock (medido: banner.top y=691 < sticky.bottom; solape real) — quick win 7.
- Modal: CTA "Enviar por WhatsApp" cortado en el borde sin pista de scroll (`v3-modal-m.png`).
- `.sticky-buy-name` trunca a "Lattafa Perfumes H…": pierde el modelo, que es justamente lo que el cliente revisa antes de pagar. Con buybox arriba (Apuesta A), reconsiderar si la barra fija sigue teniendo sentido o alcanza con el CTA + precio.
- Drawer vacío: 267 px muertos con 2 ítems (captura `v3-carrito-m.png`).
- Empty search: el H2 "NO SE ENCONTRARON PERFUMES" cae justo detrás del cookie banner (`v3-busqueda-vacia-m.png`).

**Ya está bien (no romper):** 0 violaciones axe (v1), skip-link, foco visible dorado en todo, chips con `aria-pressed`, radios nativos + flechas en quiz/modal, FAB que cede ante `[data-fab-avoid]`, safe-area en la barra fija, reduced-motion respetado en marquee y rotación de promos, modal con un solo primario y validación con foco en el campo faltante, `role=list` en grillas.

**Por verificar en la próxima pasada de tests:** comportamiento del sticky-buy + banner en 320 px (no cubierto hoy) y el modo landscape de los selectores de la ficha.

## 8. Plan sugerido en 3 pasos

**Paso 1 — Quick wins + a11y (esta semana).** Items 1–8 de la sección 5, todos bajo riesgo y sin tocar identidad ni rutas.
*Se valida:* axe 0 violaciones en `/`, `/catalogo/decants/`, una ficha y el modal abierto; script de targets (`scripts/opencode/ux3-audit.mjs` ya los mide) con 0 elementos de decisión bajo 44 px; nota de 13 px legible; build + e2e verdes. Métrica base: capturas antes/después en 375.

**Paso 2 — La decisión arriba: buybox + resumen + drawer vidriera (semanas 2–3).** Apuesta A + "qué poner" 2 y 3. Es el paquete que mueve conversión y AOV; la ficha cambia de orden pero no de piel (mismos tokens, Montserrat, cards con borde).
*Se valida:* precio y CTA visibles en el primer screen de 375 (medición de posición en el script: CTA de ficha de y≈1.900 → y<700); taps home→pedido sin cambios de ruta; con sin stock, "Avisame cuando reponga" en el primer screen; GA4: `view_item → add_to_cart` y `view_cart → begin_checkout` con la línea de resumen visible; A/B de la ficha vieja vs buybox si el tráfico lo permite.

**Paso 3 — Entradas que venden: home + catálogo + content (semana 4+).** Apuestas B, C restante (progreso de tridente en PLP) y D (blog/quiz) + reorden del catálogo de la sección 4.
*Se valida:* primera card de home en y ≤ 550 (hoy 870) en 375 y ≤ 500 en 1440 (hoy ~838); primera card de catálogo y≈458 → ≤350; `home → select_item`; % de pedidos con ≥3 decants (tridente); rutas blog→ficha y quiz→add que hoy son casi 0.

Reglas del plan: nada de frameworks nuevos ni islas de framework, rutas intactas, strings de marca/contacto siempre desde `src/site.config.ts`, y cualquier cifra nueva (pumpidas del 5 ml, costo del Uber) se confirma con el dueño antes de publicarse.
