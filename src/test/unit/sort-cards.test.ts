import { describe, it, expect } from 'vitest';
import {
  SORT_PARAM,
  normalizeSort,
  sortCards,
  applyCardOrder,
} from '@/utils/sort-cards';

interface CardData {
  price?: number | string;
  name?: string;
  addedAt?: string;
  votes?: number | string;
}

/** Card mínima con los data-* que lee sortCards (sin markup visible). */
function makeCard({ price, name, addedAt, votes }: CardData): HTMLElement {
  const el = document.createElement('div');
  el.className = 'product-card';
  el.setAttribute('data-price', price === undefined ? '' : String(price));
  el.setAttribute('data-name', name ?? '');
  el.setAttribute('data-added-at', addedAt ?? '');
  el.setAttribute('data-votes', votes === undefined ? '' : String(votes));
  return el;
}

function names(cards: readonly HTMLElement[]): string[] {
  return cards.map((c) => c.getAttribute('data-name') || '');
}

describe('normalizeSort', () => {
  it('acepta los cinco criterios de URL', () => {
    expect(normalizeSort('precio-asc')).toBe('precio-asc');
    expect(normalizeSort('precio-desc')).toBe('precio-desc');
    expect(normalizeSort('nombre')).toBe('nombre');
    expect(normalizeSort('novedades')).toBe('novedades');
    expect(normalizeSort('populares')).toBe('populares');
  });

  it('lo ausente o inválido es relevancia', () => {
    expect(normalizeSort(null)).toBe('relevancia');
    expect(normalizeSort('')).toBe('relevancia');
    expect(normalizeSort('precio')).toBe('relevancia');
    expect(normalizeSort('RELEVANCIA')).toBe('relevancia');
  });

  it('el param de URL es "orden"', () => {
    expect(SORT_PARAM).toBe('orden');
  });
});

describe('sortCards', () => {
  it('relevancia no reordena y no muta la entrada', () => {
    const cards = [
      makeCard({ name: 'Zeta', price: 1 }),
      makeCard({ name: 'Alfa', price: 999 }),
    ];
    const out = sortCards(cards, 'relevancia');
    expect(out).toEqual(cards);
    expect(out).not.toBe(cards);
  });

  it('no toca el DOM (pura)', () => {
    const parent = document.createElement('div');
    const cards = [makeCard({ name: 'B', price: 2 }), makeCard({ name: 'A', price: 1 })];
    cards.forEach((c) => parent.appendChild(c));
    sortCards(cards, 'precio-asc');
    expect(Array.from(parent.children)).toEqual(cards);
  });

  it('precio-asc compara numérico (no texto) y desempata por nombre', () => {
    const cards = [
      makeCard({ name: 'Cien', price: 100 }),
      makeCard({ name: 'Nueve', price: 9 }),
      makeCard({ name: 'B-dos', price: 50 }),
      makeCard({ name: 'A-dos', price: 50 }),
    ];
    expect(names(sortCards(cards, 'precio-asc'))).toEqual(['Nueve', 'A-dos', 'B-dos', 'Cien']);
  });

  it('precio-desc invierte y manda sin precio al final', () => {
    const cards = [
      makeCard({ name: 'Sin dato', price: undefined }),
      makeCard({ name: 'Barato', price: 5000 }),
      makeCard({ name: 'Caro', price: 60000 }),
      makeCard({ name: 'Basura', price: 'abc' }),
    ];
    expect(names(sortCards(cards, 'precio-desc'))).toEqual(['Caro', 'Barato', 'Basura', 'Sin dato']);
  });

  it('nombre ordena A–Z con locale es', () => {
    const cards = [
      makeCard({ name: 'bravo' }),
      makeCard({ name: 'ángel' }),
      makeCard({ name: 'Charlie' }),
    ];
    // Sin reordenar mayúsculas: localeCompare('es') es case-aware natural.
    expect(names(sortCards(cards, 'nombre'))).toEqual(['ángel', 'bravo', 'Charlie']);
  });

  it('novedades: addedAt desc, ausentes al final, empate por nombre', () => {
    const cards = [
      makeCard({ name: 'Vieja', addedAt: '2026-01-01' }),
      makeCard({ name: 'Sin fecha' }),
      makeCard({ name: 'Z Nueva', addedAt: '2026-11-04' }),
      makeCard({ name: 'A Nueva', addedAt: '2026-11-04' }),
    ];
    expect(names(sortCards(cards, 'novedades'))).toEqual(['A Nueva', 'Z Nueva', 'Vieja', 'Sin fecha']);
  });

  it('populares: votos desc, ausentes al final, empate por nombre', () => {
    const cards = [
      makeCard({ name: 'Poco', votes: 12 }),
      makeCard({ name: 'Sin votos' }),
      makeCard({ name: 'Z Mucha', votes: 4200 }),
      makeCard({ name: 'A Mucha', votes: 4200 }),
    ];
    expect(names(sortCards(cards, 'populares'))).toEqual(['A Mucha', 'Z Mucha', 'Poco', 'Sin votos']);
  });

  it('todas las cards sin dato conservan el orden relativo por nombre', () => {
    const cards = [makeCard({ name: 'B' }), makeCard({ name: 'A' })];
    expect(names(sortCards(cards, 'novedades'))).toEqual(['A', 'B']);
    expect(names(sortCards(cards, 'populares'))).toEqual(['A', 'B']);
  });
});

describe('applyCardOrder', () => {
  it('reordena los nodos existentes con append (misma identidad)', () => {
    const parent = document.createElement('div');
    const cards = [makeCard({ name: 'A' }), makeCard({ name: 'B' }), makeCard({ name: 'C' })];
    cards.forEach((c) => parent.appendChild(c));
    cards[1].style.display = 'none';

    const order = sortCards(cards, 'nombre').reverse();
    expect(Array.from(parent.children)).toEqual(cards); // sortCards no tocó el DOM
    applyCardOrder(parent, order);

    expect(Array.from(parent.children)).toEqual([cards[2], cards[1], cards[0]]);
    // Movió los mismos elementos (no clones): listeners y display sobreviven.
    expect(parent.children[1]).toBe(cards[1]);
    expect((parent.children[1] as HTMLElement).style.display).toBe('none');
  });

  it('no lanza con contenedor null', () => {
    expect(() => applyCardOrder(null, [makeCard({ name: 'A' })])).not.toThrow();
  });
});
