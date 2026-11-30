import type { Perfume } from '@/data/types';
import { isSizeAvailable, primarySize } from '@/utils/stock';
import { normalizeText } from '@/utils/text';

/** Cuántas cards muestra la ficha en "Podría interesarte". */
const RELATED_COUNT = 4;

function allNotes(p: Perfume): Set<string> {
  return new Set([...p.notes.top, ...p.notes.heart, ...p.notes.base].map(normalizeText));
}

function gendersCompatible(a: Perfume['gender'], b: Perfume['gender']): boolean {
  return a === b || a === 'unisex' || b === 'unisex';
}

/**
 * Afinidad entre la ficha actual y un candidato: misma familia pesa
 * más que el género, las notas compartidas desempatan y el stock
 * del talle primario (decant, o frasco si no tuviera) evita sugerir
 * primero los agotados.
 */
/**
 * Puntaje de afinidad para "Podría interesarte".
 *
 * Orden por RELEVANCIA a propósito (v3 §3.4): el simil más parecido va primero.
 * El stock suma 1 punto pero NO reordena por disponibilidad: si el más parecido
 * está sin stock, igual conviene mostrarlo (chip + recuperación en la ficha).
 * El orden por stock se aplica a los listados (catálogo, familias, notas).
 */
export function relatedScore(current: Perfume, candidate: Perfume): number {
  let score = 0;
  if (candidate.olfactoryFamily === current.olfactoryFamily) score += 3;
  const currentNotes = allNotes(current);
  for (const note of allNotes(candidate)) {
    if (currentNotes.has(note)) score += 1;
  }
  if (gendersCompatible(current.gender, candidate.gender)) score += 1;
  const size = primarySize(candidate);
  if (size && isSizeAvailable(size)) score += 1;
  return score;
}

/**
 * Relacionados para "Podría interesarte": ordenados por afinidad,
 * determinístico (el build estático congela el orden; el desempate
 * es el orden del catálogo). Nunca incluye la ficha actual.
 */
export function getRelated(
  current: Perfume,
  all: readonly Perfume[],
  count: number = RELATED_COUNT
): Perfume[] {
  return all
    .map((p, index) => ({ p, index, score: p.id === current.id ? -1 : relatedScore(current, p) }))
    .filter((r) => r.score >= 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, count)
    .map((r) => r.p);
}
