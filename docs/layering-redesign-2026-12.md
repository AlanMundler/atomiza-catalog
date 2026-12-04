# Layering — rediseño UX/UI mobile-first (diciembre 2026)

Objetivo: que `/layering/` se entienda en segundos, sea cómoda de usar en celular y no tenga exceso de información. Se conserva la identidad (Montserrat, paleta, radios rectos, bordes finos) y toda la información: lo que no está visible vive en disclosures.

## Antes / después

| | Antes | Después |
|---|---|---|
| Secciones visibles | 10 numeradas (01–09 + CTA) | 7 sin numeración |
| Alto en 390 px | 15.982 px | **6.530 px (−59 %)** |
| HTML | 143 KB | 115 KB (−20 %) |
| Hero | Combo estrella + kicker + trust + nav sticky de 7 anchors | Título + 1 línea + 2 CTAs + 3 roles |
| Combinador | Búsqueda + 2 selects + resultado + ratio + copiar link + fichas | 2 selects + resultado + 1 CTA con total |
| Pares curados | 3 grupos de filtros + orden + 6 cards largas | 3 cards compactas + “ver los 19 restantes” |
| Pasos | 5 | 3 |
| Qué evitar | 4 items con barra roja lateral | 3 items con borde completo |
| Matriz / seguridad / clima | 3 secciones completas | 4 disclosures en “Para profundizar” |
| FAQ visible | 7 | 4 (las 7 siguen en JSON-LD) |

## Decisiones

- **La herramienta primero.** El combinador arranca inmediatamente después del hero; el contenido editorial ya no bloquea el uso.
- **Una acción principal por bloque.** En el combinador, un único CTA (“Agregar los dos · total”); se quitaron copiar link y fichas duplicadas. En el CTA final, dos acciones.
- **Progressive disclosure.** “Qué es”, matriz de familias, piel/ropa y clima pasan a `<details>`. El texto sigue en el HTML para SEO y se abre en un toque.
- **Menos decisiones en la galería.** Se fueron los filtros por estación/momento/familia y el orden: la lista ya está curada. 3 cards visibles + “ver los 19 restantes”.
- **Mobile real.** Controles de 44 px, selects nativos, CTA full width, sin overflow en 320–1280; el FAB de WhatsApp cede cuando un select o CTA de la herramienta cae en su esquina.
- **El estado sigue en la URL** (`?a=&b=`), el par se agrega al carrito y el resultado inicial funciona sin JS.

## Verificación

- `npm run lint`: 0 errores, 0 warnings (5 hints preexistentes).
- `npm test`: 250/250.
- `npm run build`: 200 páginas.
- E2E `layering.spec.ts`: 9/9 (tests actualizados a la nueva UX).
- E2E chromium completo: 73 passed + 1 skip + 1 flaky de catálogo que pasa aislado.
- axe-core: 0 violaciones en 390 y 1280.
- Detector Impeccable: solo `overused-font` (Montserrat, decisión de marca); sin texto chico ni overflow.
- Sin scroll horizontal en 320, 390, 768 y 1280.

## Archivos

- `src/pages/layering/index.astro` — estructura, copy y CSS de la página.
- `src/test/e2e/layering.spec.ts` — tests alineados a la nueva UX.

## Trade-offs

- Se removió la búsqueda del combinador: con selects nativos agrupados por rol y 20 pares curados, el beneficio no compensaba el tercer control.
- Se removió el combo estrella del hero: el combinador ya muestra un par con imágenes y precio al primer scroll.
- La proporción se movió al paso de aplicación (la dosis total no supera la de un perfume solo), para no repetirla en cada card.
- La FAQ visible baja a 4; las respuestas restantes siguen en el JSON-LD y en “Para profundizar”.
