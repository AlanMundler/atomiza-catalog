/** Lógica pura del filtrado del catálogo (sin DOM, testeable). */

import type { Perfume, PerfumeSize } from '@/data/types';
import { DECANT_ML, getStockStatus, primarySize } from '@/utils/stock';
import type { StockStatus } from '@/data/types';

const GENDERS: Record<string, string[]> = {
  masculino: ['masculino', 'unisex'],
  femenino: ['femenino', 'unisex'],
  unisex: ['unisex'],
};

/** Normaliza el filtro que viene en la URL; lo desconocido es 'all'. */
export function normalizeFilter(raw: string | null): string {
  const value = raw || 'all';
  return Object.hasOwn(GENDERS, value) ? value : 'all';
}

/**
 * Si un perfume de cierto género pasa el filtro: `all` deja pasar todo y
 * `unisex` pasa tanto en el filtro masculino como en el femenino.
 */
export function genderMatches(gender: string, filter: string): boolean {
  if (filter === 'all') return true;
  const allowed = GENDERS[filter] || [];
  return allowed.includes(gender);
}

interface CardMatchInput {
  gender: string;
  searchText: string;
  perfumeId: string;
  filter: string;
  query: string;
  fuzzyIds: Set<string> | null;
}

/**
 * Decisión de visibilidad de una card: primero género, después búsqueda
 * (match difuso por ID si hay índice, si no substring insensible a caso).
 */
export function cardMatches(input: CardMatchInput): boolean {
  if (!genderMatches(input.gender, input.filter)) return false;
  if (!input.query) return true;
  if (input.fuzzyIds) return input.fuzzyIds.has(input.perfumeId);
  return input.searchText.includes(input.query.toLowerCase());
}

/**
 * Talle que corresponde a cada modo del catálogo.
 * - `decants`: el decant de 5 ml (con `primarySize` como fallback).
 * - `frascos`: el frasco original de 90/100 ml; si hay varios, el de mayor ml.
 * Devuelve `undefined` si el perfume no tiene talle para ese modo.
 */
export function sizeForMode(perfume: Perfume, mode: 'decants' | 'frascos'): PerfumeSize | undefined {
  if (mode === 'decants') {
    return perfume.sizes.find((s) => s.ml === DECANT_ML) || primarySize(perfume);
  }
  const bottles = perfume.sizes.filter((s) => s.ml >= 90);
  if (bottles.length === 0) return undefined;
  return bottles.reduce((max, size) => (size.ml > max.ml ? size : max));
}

/** Rango de disponibilidad para el orden de listado (v3 §3.4). */
const STOCK_RANK: Record<StockStatus, number> = {
  'in-stock': 0,
  'low-stock': 1,
  'out-of-stock': 2,
};

/**
 * Comparador de lista (SSR, determinístico): primero EN STOCK, después
 * POCO STOCK, después SIN STOCK; dentro de cada grupo, orden por nombre
 * (locale es). Estable por contrato de ES2019 + desempate explícito.
 * Exportado para que familias/notas/relacionados puedan adoptarlo con su
 * propio talle (hoy solo lo consume perfumesForMode).
 */
export function byStockThenName(mode: 'decants' | 'frascos'): (a: Perfume, b: Perfume) => number {
  return (a, b) => {
    const sizeA = sizeForMode(a, mode);
    const sizeB = sizeForMode(b, mode);
    const rankA = sizeA ? STOCK_RANK[getStockStatus(sizeA)] : 2;
    const rankB = sizeB ? STOCK_RANK[getStockStatus(sizeB)] : 2;
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name, 'es');
  };
}

/**
 * Perfumes que tienen talle para el modo, ordenados por disponibilidad y
 * luego por nombre (es). Los sin stock se incluyen: la card los muestra
 * con chip SIN STOCK, pero al final de la lista (v3 §3.4).
 */
export function perfumesForMode(perfumes: Perfume[], mode: 'decants' | 'frascos'): Perfume[] {
  return perfumes
    .filter((perfume) => sizeForMode(perfume, mode) !== undefined)
    .sort(byStockThenName(mode));
}

/**
 * Texto del contador. Sin filtro ni búsqueda dice "N disponibles", igual que
 * el SSR (`CatalogView`), para que la hidratación no cambie el texto.
 * Con filtro/búsqueda: "3 perfumes encontrados en femenino para ...".
 */
export function buildResultsText(visible: number, filter: string, search: string): string {
  if (filter === 'all' && !search) {
    return `${visible} ${visible === 1 ? 'disponible' : 'disponibles'}`;
  }
  let text = `${visible} ${visible === 1 ? 'perfume' : 'perfumes'} encontrado${visible !== 1 ? 's' : ''}`;
  if (filter !== 'all') text += ` en ${filter}`;
  if (search) text += ` para "${search}"`;
  return text;
}

/**
 * Búsqueda difusa simple (sin deps) para <100 items.
 * Devuelve los IDs que matchean por subsequencia ordenada (fuzzy match ligero).
 */
export function fuzzySearchIds(
  index: { id: string; text: string }[],
  query: string
): Set<string> {
  const q = query.toLowerCase();
  const ids = new Set<string>();
  for (const item of index) {
    const t = item.text.toLowerCase();
    let qi = 0;
    for (let ti = 0; ti < t.length && qi < q.length; ti++) {
      if (t[ti] === q[qi]) qi++;
    }
    if (qi === q.length) ids.add(item.id);
  }
  return ids;
}
