import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { initQuickAdd } from '@/utils/quick-add';
import { site } from '@/site.config';

function mountCard(attrs = 'data-perfume-id="p1"', sizeMl = 5): { btn: HTMLElement; root: HTMLElement } {
  // Markup real de ProductCard: wrapper + link estirado + botón hermano
  // (nunca botón dentro del link: es HTML inválido y rompe teclado).
  document.body.innerHTML = `
    <div class="product-card" ${attrs}>
      <a class="product-card-link" href="/producto/p1/">Detalle</a>
      <button type="button" data-quick-add data-size-ml="${sizeMl}" aria-label="Agregar">
        <span>+</span>
      </button>
    </div>
  `;
  return {
    btn: document.querySelector('[data-quick-add]') as HTMLElement,
    root: document.body,
  };
}

function clickQuickAdd(btn: HTMLElement): MouseEvent {
  const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
  btn.dispatchEvent(ev);
  return ev;
}

describe('initQuickAdd', () => {
  beforeAll(() => {
    initQuickAdd();
  });

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('primera alta de la sesión: dispara cart:add, abre el carrito y marca el flag', () => {
    const { btn } = mountCard();
    const seen: { type: string; detail?: unknown }[] = [];
    const onAdd = (e: Event) => seen.push({ type: 'cart:add', detail: (e as CustomEvent).detail });
    const onOpen = () => seen.push({ type: 'cart:open' });
    window.addEventListener('cart:add', onAdd);
    window.addEventListener('cart:open', onOpen);

    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    btn.querySelector('span')!.dispatchEvent(ev);

    expect(ev.defaultPrevented).toBe(false);
    expect(seen).toContainEqual({
      type: 'cart:add',
      detail: { perfumeId: 'p1', sizeMl: 5, quantity: 1 },
    });
    expect(seen).toContainEqual({ type: 'cart:open' });
    expect(sessionStorage.getItem(site.storage.quickAddSeen)).toBe('1');

    window.removeEventListener('cart:add', onAdd);
    window.removeEventListener('cart:open', onOpen);
  });

  it('segunda alta de la sesión: no abre el drawer, mantiene cart:add y da feedback en el botón', () => {
    vi.useFakeTimers();
    try {
      const { btn } = mountCard();
      const events: string[] = [];
      const onAdd = () => events.push('cart:add');
      const onOpen = () => events.push('cart:open');
      window.addEventListener('cart:add', onAdd);
      window.addEventListener('cart:open', onOpen);

      clickQuickAdd(btn);
      expect(events).toEqual(['cart:add', 'cart:open']);

      events.length = 0;
      clickQuickAdd(btn);

      // Sin auto-open, pero el alta sigue saliendo (el drawer emite cart:update).
      expect(events).toEqual(['cart:add']);
      expect(sessionStorage.getItem(site.storage.quickAddSeen)).toBe('1');

      // Feedback: check temporal en el botón, sin textos nuevos.
      expect(btn.classList.contains('is-added')).toBe(true);
      expect(btn.innerHTML).toContain('<polyline');

      vi.advanceTimersByTime(1000);
      expect(btn.classList.contains('is-added')).toBe(false);
      expect(btn.innerHTML).toContain('<span>+</span>');

      window.removeEventListener('cart:add', onAdd);
      window.removeEventListener('cart:open', onOpen);
    } finally {
      vi.useRealTimers();
    }
  });

  it('con el flag ya en sessionStorage (recarga en la misma sesión) no auto-abre', () => {
    sessionStorage.setItem(site.storage.quickAddSeen, '1');
    const { btn } = mountCard();
    const adds: CustomEvent[] = [];
    let opens = 0;
    const onAdd = (e: Event) => adds.push(e as CustomEvent);
    const onOpen = () => opens++;
    window.addEventListener('cart:add', onAdd);
    window.addEventListener('cart:open', onOpen);

    clickQuickAdd(btn);

    expect(adds).toHaveLength(1);
    expect(adds[0].detail).toEqual({ perfumeId: 'p1', sizeMl: 5, quantity: 1 });
    expect(opens).toBe(0);

    window.removeEventListener('cart:add', onAdd);
    window.removeEventListener('cart:open', onOpen);
  });

  it('altas sucesivas mantienen la cadena cart:add → cart:update (badge del header)', () => {
    const { btn } = mountCard();
    const updates: string[] = [];
    // Contrato del drawer: al recibir cart:add suma y emite cart:update.
    const onAdd = () => window.dispatchEvent(new CustomEvent('cart:update'));
    const onUpdate = () => updates.push('cart:update');
    window.addEventListener('cart:add', onAdd);
    window.addEventListener('cart:update', onUpdate);

    clickQuickAdd(btn);
    clickQuickAdd(btn);

    expect(updates).toEqual(['cart:update', 'cart:update']);

    window.removeEventListener('cart:add', onAdd);
    window.removeEventListener('cart:update', onUpdate);
  });

  it('envía el talle de la card cuando es un frasco (100 ml)', () => {
    const { btn } = mountCard('data-perfume-id="p2"', 100);
    const adds: CustomEvent[] = [];
    const onAdd = (e: Event) => adds.push(e as CustomEvent);
    window.addEventListener('cart:add', onAdd);

    clickQuickAdd(btn);

    expect(adds).toHaveLength(1);
    expect(adds[0].detail).toEqual({ perfumeId: 'p2', sizeMl: 100, quantity: 1 });

    window.removeEventListener('cart:add', onAdd);
  });

  it('dentro de un link: cancela la navegación del anchor', () => {
    document.body.innerHTML = `
      <a class="product-card" href="/producto/p3/" data-perfume-id="p3">
        <button type="button" data-quick-add data-size-ml="5">+</button>
      </a>
    `;
    const btn = document.querySelector('[data-quick-add]') as HTMLElement;
    const adds: CustomEvent[] = [];
    const onAdd = (e: Event) => adds.push(e as CustomEvent);
    window.addEventListener('cart:add', onAdd);

    const ev = clickQuickAdd(btn);

    expect(ev.defaultPrevented).toBe(true);
    expect(adds).toHaveLength(1);

    window.removeEventListener('cart:add', onAdd);
  });

  it('ignora clicks fuera del botón y botones deshabilitados', () => {
    const { btn, root } = mountCard();
    let count = 0;
    const onAdd = () => count++;
    window.addEventListener('cart:add', onAdd);

    root.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    btn.setAttribute('disabled', '');
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(count).toBe(0);

    window.removeEventListener('cart:add', onAdd);
  });

  it('el botón quick-add no vive dentro del link (HTML válido)', () => {
    const { btn } = mountCard();
    expect(btn.closest('a')).toBeNull();
    expect(btn.closest('.product-card')?.getAttribute('data-perfume-id')).toBe('p1');
  });
});
