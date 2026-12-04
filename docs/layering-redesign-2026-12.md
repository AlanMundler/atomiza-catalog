# Layering: rediseño de la página (diciembre 2026)

La página tenía 10 secciones y mucho texto antes de llegar a la herramienta. La idea fue que se entienda rápido, que se pueda usar con una mano en el celular y que no haya que leer todo para armar un par.

## Cómo quedó

| | Antes | Ahora |
|---|---|---|
| Secciones visibles | 10, numeradas | 7, sin números |
| Alto en un celular de 390 px | 15.982 px | 6.453 px (59 % menos) |
| HTML de la página | 143 KB | 115 KB |
| Hero | combo estrella, kicker, sellos y una barra con 7 links | título, una línea, dos botones y los 3 roles |
| Combinador | búsqueda, 2 selects, proporción, copiar link y fichas | 2 selects, cómo se llevan y un botón con el total |
| Pares que ya probamos | 3 grupos de filtros, orden y 6 tarjetas largas | 3 tarjetas cortas y un botón para ver el resto |
| Pasos | 5 | 3 |
| Errores | 4 | 3 |
| Matriz, piel y clima | 3 secciones enteras | 4 bloques que se abren con un toque |
| Preguntas visibles | 7 | 4 (las 7 quedan en el JSON-LD) |

## Por qué

- La herramienta va primero. El combinador aparece apenas bajás un poco, sin pasar por la explicación larga.
- Una acción principal por bloque. En el combinador hay un solo botón para agregar los dos decants. Antes también estaban copiar link y las fichas, que repetían lo que ya se veía.
- Lo largo queda guardado. La explicación, la matriz, el cuidado de la piel y el clima están en “Si querés saber más”. El texto sigue en la página para Google y se abre en un toque.
- Menos filtros. La lista de pares ya está elegida; con 3 tarjetas a la vista y un botón para ver el resto alcanza. Antes había que elegir estación, momento y familia.
- En el celular: controles grandes, selects nativos, botones de ancho completo y nada que se salga de la pantalla. El botón de WhatsApp se corre cuando tapa un control o el resultado.

## Lo que no cambió

- La identidad: Montserrat, la paleta, los bordes rectos.
- Todo el contenido. Lo que no se ve está en los bloques que se abren.
- La lógica de afinidad, el stock real y los precios que salen del catálogo.
- La URL con el par (`?a=&b=`), el carrito y el resultado inicial sin JavaScript.

## Cómo se comprobó

- Lint: 0 errores y 0 avisos.
- 250 pruebas unitarias.
- Build de 200 páginas.
- 9 de 9 pruebas de layering.
- 74 pruebas de navegador en Chromium, 1 salteada.
- axe: 0 problemas en 390 y 1280.
- El detector de Impeccable solo marcó la fuente Montserrat (es la de la marca).
- Sin scroll horizontal en 320, 390, 768 y 1280.

## Archivos

- `src/pages/layering/index.astro`: estructura, textos y estilos.
- `src/test/e2e/layering.spec.ts`: pruebas actualizadas.
- `src/utils/layering.ts`: textos del resultado del combinador.
- `src/data/layering.ts`: textos de los 22 pares.

## Lo que se dejó afuera

- La búsqueda del combinador. Con los selects agrupados por rol y 20 pares elegidos, no hacía falta un tercer control.
- El combo estrella del hero. El combinador ya muestra un par con fotos y precio apenas bajás.
- La proporción en cada tarjeta. La dosis quedó en el paso 2, para no repetirla en todos lados.
- Las otras 3 preguntas de la FAQ. Siguen en el JSON-LD y en “Si querés saber más”.
