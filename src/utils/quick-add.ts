import { site } from '@/site.config';

declare global {
  interface Window {
    __ATZ_QUICKADD?: boolean;
  }
}

const QUICK_ADD_SEEN_KEY = site.storage.quickAddSeen;

// Check provisorio que reemplaza al "+" ~1s después de sumar: feedback sin
// textos nuevos y sin abrir el drawer en cada alta.
const CHECK_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
  '<polyline points="20 6 9 17 4 12"></polyline></svg>';

const FEEDBACK_MS = 1000;

interface FeedbackState {
  original: string;
  timer: ReturnType<typeof setTimeout>;
}

const feedbackByButton = new WeakMap<HTMLElement, FeedbackState>();

/**
 * El drawer se auto-abre solo en la primera alta de la sesión. Si no hay
 * sessionStorage (modo privado restrictivo), se mantiene el comportamiento
 * clásico: abrir el drawer.
 */
function isFirstQuickAdd(): boolean {
  try {
    if (sessionStorage.getItem(QUICK_ADD_SEEN_KEY) !== null) return false;
    sessionStorage.setItem(QUICK_ADD_SEEN_KEY, '1');
    return true;
  } catch {
    return true;
  }
}

/** Micro-feedback en el botón: check + clase temporal, se revierte solo. */
function flashAdded(btn: HTMLElement): void {
  const pending = feedbackByButton.get(btn);
  if (pending) clearTimeout(pending.timer);
  const original = pending?.original ?? btn.innerHTML;
  btn.classList.add('is-added');
  btn.innerHTML = CHECK_ICON;
  const timer = setTimeout(() => {
    btn.classList.remove('is-added');
    btn.innerHTML = original;
    feedbackByButton.delete(btn);
  }, FEEDBACK_MS);
  feedbackByButton.set(btn, { original, timer });
}

/**
 * Quick-add global: cualquier `[data-quick-add]` dentro de una
 * `.product-card` suma 1 unidad al carrito sin salir del grid. La primera
 * alta de la sesión abre el drawer; las siguientes dan feedback en el botón
 * (el usuario abre el carrito desde el header cuando quiera). Delegación en
 * `document` para cubrir home, catálogo, familias, decants y relacionadas
 * (incluye navegaciones ClientRouter).
 *
 * OJO: se escucha en fase CAPTURA. El ClientRouter registra su listener en
 * burbuja (antes que este módulo) e inicia la navegación SPA al hacer click
 * en la card (que es un `<a>`): en burbuja ya es tarde para frenarlo.
 * `stopPropagation()` en captura impide que el router lo vea y
 * `preventDefault()` cancela la navegación nativa.
 */
export function initQuickAdd(): void {
  if (typeof window === 'undefined') return;
  if (window.__ATZ_QUICKADD) return;
  window.__ATZ_QUICKADD = true;

  document.addEventListener(
    'click',
    (e) => {
      const target = e.target;
      if (!target || typeof (target as Element).closest !== 'function') return;
      const btn = (target as Element).closest('[data-quick-add]');
      if (!btn || !(btn instanceof HTMLElement)) return;
      if (btn.hasAttribute('disabled')) return;
      // Solo hay navegación que frenar si el botón vive dentro de un link
      // (card clickeable). Si no, el click sigue su curso normal.
      if (btn.closest('a')) {
        e.preventDefault();
        e.stopPropagation();
      }
      const card = btn.closest('.product-card');
      const perfumeId = card?.getAttribute('data-perfume-id') || '';
      const sizeMl = parseInt(btn.getAttribute('data-size-ml') || '5', 10);
      if (!perfumeId || !Number.isFinite(sizeMl)) return;
      window.dispatchEvent(
        new CustomEvent('cart:add', { detail: { perfumeId, sizeMl, quantity: 1 } })
      );
      if (isFirstQuickAdd()) {
        window.dispatchEvent(new CustomEvent('cart:open'));
      } else {
        flashAdded(btn);
      }
    },
    true
  );
}
