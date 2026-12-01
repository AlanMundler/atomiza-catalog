/**
 * Ordenamiento client-side del catálogo ("Ordenar por").
 *
 * `sortCards` es pura: recibe las cards ya presentes en el DOM (con sus
 * data-price/data-name/data-added-at/data-votes) y devuelve el orden, sin
 * tocar nada. `applyCardOrder` reordena los nodos EXISTENTES con appendChild:
 * los listeners y el `style.display` del filtrado se conservan (nada de
 * innerHTML, nada de clones: quick-add y los chips no se enteran).
 *
 * Conveniencia: `normalizeSort` valida el param `?orden=` de la URL; lo
 * desconocido es "relevancia" (el orden SSR, que no se reordena).
 */

export type SortCriterion =
  | 'relevancia'
  | 'precio-asc'
  | 'precio-desc'
  | 'nombre'
  | 'novedades'
  | 'populares';

/** Nombre del param de URL que lleva el criterio. */
export const SORT_PARAM = 'orden';

const CRITERIA: readonly SortCriterion[] = [
  'relevancia',
  'precio-asc',
  'precio-desc',
  'nombre',
  'novedades',
  'populares',
];

/** Normaliza el valor de `?orden=`; lo ausente o inválido es 'relevancia'. */
export function normalizeSort(raw: string | null | undefined): SortCriterion {
  return (raw && (CRITERIA as readonly string[]).includes(raw) ? raw : 'relevancia') as SortCriterion;
}

/** Número del data-* indicado; null si está ausente, vacío o no es número. */
function readNumber(card: HTMLElement, attr: string): number | null {
  const raw = card.getAttribute(attr);
  if (raw === null || raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function readText(card: HTMLElement, attr: string): string {
  return card.getAttribute(attr) || '';
}

/**
 * Comparador de desempate por nombre (A–Z, es). Las cards sin nombre quedan
 * últimas para que el orden no dependa de atributos ausentes.
 */
function byName(a: HTMLElement, b: HTMLElement): number {
  return readText(a, 'data-name').localeCompare(readText(b, 'data-name'), 'es');
}

function compareBy(criterion: SortCriterion): (a: HTMLElement, b: HTMLElement) => number {
  switch (criterion) {
    case 'precio-asc':
      return (a, b) => {
        const pa = readNumber(a, 'data-price');
        const pb = readNumber(b, 'data-price');
        if (pa === null && pb === null) return byName(a, b);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb || byName(a, b);
      };
    case 'precio-desc':
      return (a, b) => {
        const pa = readNumber(a, 'data-price');
        const pb = readNumber(b, 'data-price');
        if (pa === null && pb === null) return byName(a, b);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pb - pa || byName(a, b);
      };
    case 'nombre':
      return (a, b) => byName(a, b);
    case 'novedades':
      // YYYY-MM-DD compara bien como texto; desc = más nueva primero.
      return (a, b) => {
        const da = readText(a, 'data-added-at');
        const db = readText(b, 'data-added-at');
        if (!da && !db) return byName(a, b);
        if (!da) return 1;
        if (!db) return -1;
        return db.localeCompare(da) || byName(a, b);
      };
    case 'populares':
      return (a, b) => {
        const va = readNumber(a, 'data-votes');
        const vb = readNumber(b, 'data-votes');
        if (va === null && vb === null) return byName(a, b);
        if (va === null) return 1;
        if (vb === null) return -1;
        return vb - va || byName(a, b);
      };
    case 'relevancia':
    default:
      // No reordena: devuelve las cards tal como las pintó el SSR.
      return () => 0;
  }
}

/**
 * Orden esperado de las cards para el criterio (copia nueva; el arreglo de
 * entrada no se muta y el DOM no se toca). Con 'relevancia' devuelve el
 * mismo orden de entrada.
 */
export function sortCards(
  cards: readonly HTMLElement[],
  criterion: SortCriterion
): HTMLElement[] {
  if (criterion === 'relevancia') return [...cards];
  return [...cards].sort(compareBy(criterion));
}

/**
 * Materializa el orden en el contenedor moviendo los nodos existentes con
 * appendChild. Las cards ocultas (display:none del filtrado) se reordenan
 * junto con las visibles: siguen ocultas, solo cambia su posición en el DOM.
 */
export function applyCardOrder(container: Element | null, order: readonly HTMLElement[]): void {
  if (!container) return;
  order.forEach((card) => container.appendChild(card));
}
