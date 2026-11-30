import { assetUrl } from '@/site.config';
import {
  escapeHtml,
  formatPrice,
  cartTotals,
  resolveCartItems,
  type ResolvedCartItem,
} from '@/utils/formatters';
import {
  TRIDENT_COUNT,
  TRIDENT_DISCOUNT,
} from '@/utils/trident';
import { DECANT_ML, isSizeAvailable } from '@/utils/stock';
import type { CartItem, Perfume, PerfumeSize } from '@/data/types';

/** Estado vacío del drawer, con salida al catálogo. */
export function cartEmptyHtml(): string {
  return `
    <div class="cart-empty">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
        <circle cx="9" cy="21" r="1"></circle>
        <circle cx="20" cy="21" r="1"></circle>
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
      </svg>
      <p class="cart-empty-text">Tu carrito está vacío</p>
      <p class="cart-empty-subtext">Todavía no elegiste ningún decant</p>
      <a href="${assetUrl('catalogo/decants/')}" class="btn btn--primary btn--md empty-cta">Ver catálogo</a>
    </div>
  `;
}

/**
 * Mini-cards "Completá tu tridente" (v3 §3.3): con 1-2 productos el drawer
 * tenía ~267 px de espacio muerto justo en la pantalla de mayor intención.
 * Se ofrecen hasta 2 decants de 5 ml EN STOCK que no estén en el carrito,
 * con quick-add directo (no empuja a salir del funnel). Determinístico:
 * recorre el catálogo en su orden y salta lo ya elegido; sin candidatos,
 * devuelve vacío y el drawer queda como estaba.
 */
export function tridentSuggestHtml(
  resolved: ResolvedCartItem[],
  perfumesMap: Map<string, Perfume>
): string {
  const inCart = new Set(resolved.map((r) => r.perfumeId));
  const candidates: { perfume: Perfume; size: PerfumeSize }[] = [];
  for (const perfume of perfumesMap.values()) {
    if (inCart.has(perfume.id)) continue;
    const size = perfume.sizes.find((s) => s.ml === DECANT_ML && isSizeAvailable(s));
    if (!size) continue;
    candidates.push({ perfume, size });
    if (candidates.length >= 2) break;
  }
  if (candidates.length === 0) return '';
  const es = escapeHtml;
  const rows = candidates
    .map(({ perfume, size }) => `
    <div class="cart-suggest-item" role="listitem">
      <span class="cart-suggest-image"><img src="${es(assetUrl(perfume.images?.[0]?.src))}" alt="" loading="lazy" width="56" height="56" /></span>
      <span class="cart-suggest-info">
        <span class="cart-suggest-name">${es(`${perfume.brand} ${perfume.name}`)}</span>
        <span class="cart-suggest-price">${formatPrice(size.price)}</span>
      </span>
      <button type="button" class="cart-suggest-add" data-suggest-add data-perfume-id="${es(perfume.id)}" data-size-ml="${size.ml}" aria-label="Agregar ${es(`${perfume.brand} ${perfume.name}`)} al pedido">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
    </div>`)
    .join('');
  return `<div class="cart-suggest">
    <p class="cart-suggest-title">Completá tu tridente</p>
    <div class="cart-suggest-list" role="list" aria-label="Sugerencias para tu pedido">${rows}</div>
  </div>`;
}

/**
 * Contenido completo del drawer: items + nudge de tridente + resumen.
 * Precios y stock salen del catálogo vivo, nunca del snapshot del carrito.
 */
export function cartContentHtml(items: CartItem[], perfumesMap: Map<string, Perfume>): string {
  const resolved = resolveCartItems(items, perfumesMap);
  const unavailableCount = resolved.filter((r) => !r.available).length;
  // El subtotal SIEMPRE se calcula contra el catálogo vivo (igual que el
  // mensaje de pedido), nunca con el precio snapshot del carrito.
  const { subtotal, orderableCount, tridentes, discount, total } = cartTotals(resolved);
  // Con 1-2 decants conviene sumar: el nudge lleva al catálogo (acción),
  // no a otra página intermedia.
  const missing = TRIDENT_COUNT - orderableCount;
  // Tira fina de progreso (no caja): con 1-2 decants el próximo hito
  // siempre es el primer tridente (−$2.000).
  let dots = '';
  for (let i = 0; i < TRIDENT_COUNT; i++) {
    dots += `<i class="${i < orderableCount ? 'on' : ''}"></i>`;
  }
  const tridentNudge = orderableCount > 0 && missing > 0
    ? `<a class="trident-nudge" href="${assetUrl('catalogo/decants/')}"><span class="trident-dots" aria-hidden="true">${dots}</span><span>Te falta${missing === 1 ? '' : 'n'} ${missing} para −${formatPrice(TRIDENT_DISCOUNT)}</span><span aria-hidden="true">→</span></a>`
    : tridentes > 0
      ? `<p class="trident-nudge trident-nudge--ready"><span aria-hidden="true">✓</span><span>${tridentes} ${tridentes === 1 ? 'tridente' : 'tridentes'}: −${formatPrice(discount)} en tu pedido</span></p>`
      : '';

  // Vidriera dentro del drawer (v3 §3.3): solo con 1-2 decants (el hueco
  // muerto y la oportunidad coinciden); con 3+ el tridente ya está listo.
  const suggestions = orderableCount > 0 && missing > 0
    ? tridentSuggestHtml(resolved, perfumesMap)
    : '';

  const totalsHtml = discount > 0
    ? `<div class="order-summary-line">
        <span class="order-summary-label">Subtotal</span>
        <span class="order-summary-value">${formatPrice(subtotal)}</span>
      </div>
      <div class="order-summary-line order-summary-line--discount">
        <span class="order-summary-label">Descuento tridente</span>
        <span class="order-summary-value">−${formatPrice(discount)}</span>
      </div>
      <div class="order-summary-line order-summary-line--total">
        <span class="order-summary-label">Total</span>
        <span class="order-summary-value" data-cart-total>${formatPrice(total)}</span>
      </div>`
    : `<div class="order-summary-line order-summary-line--total">
        <span class="order-summary-label">Total estimado</span>
        <span class="order-summary-value" data-cart-total>${formatPrice(total)}</span>
      </div>`;

  return `
    <ul class="cart-items" role="list" aria-label="Artículos en el carrito">
      ${resolved.map(itemHtml).join('')}
    </ul>
    ${tridentNudge}
    ${suggestions}
    <div class="order-summary" role="region" aria-label="Resumen del pedido">
      ${totalsHtml}
      ${
        unavailableCount > 0
          ? `<p class="order-summary-note">${unavailableCount === 1 ? 'Un perfume quedó sin stock y no se incluye en el total' : `${unavailableCount} perfumes quedaron sin stock y no se incluyen en el total`}</p>`
          : ''
      }
      <p class="order-summary-note">El total final se confirma al coordinar el envío</p>
      <button type="button" class="btn btn--primary btn--lg order-summary-btn" data-finalize-order data-fab-avoid>
        Armar pedido
      </button>
    </div>
  `;
}

export function itemHtml(item: ResolvedCartItem): string {
  const perfume = item.perfume || ({} as Perfume);
  const brand = perfume.brand || item.perfumeId;
  const name = perfume.name || item.perfumeId;
  const image = assetUrl(perfume.images?.[0]?.src);
  const size = item.size;
  const available = item.available;
  const displayQuantity = available ? item.quantity : item.requestedQuantity;
  const lineTotal = available ? size.price * item.quantity : 0;
  const es = escapeHtml;

  return `
    <li class="cart-item${available ? '' : ' cart-item--unavailable'}" data-perfume-id="${es(item.perfumeId)}" data-size-ml="${es(size.ml)}">
      <div class="cart-item-image">
        <img src="${es(image)}" alt="${es(brand)} ${es(name)}" loading="lazy" width="64" height="64" />
      </div>
      <div class="cart-item-info">
        <div class="cart-item-brand">${es(brand)}</div>
        <div class="cart-item-name">${es(name)}</div>
        <div class="cart-item-meta">
          <span class="cart-item-size">${es(size.ml)}ml</span>
          ${available && item.quantity > 1 ? `<span class="cart-item-price">${formatPrice(size.price)}</span>` : ''}
          ${!available ? '<span class="cart-item-status">SIN STOCK</span>' : ''}
        </div>
      </div>
      <div class="cart-item-controls">
        <div class="cart-item-quantity">
          <button type="button" class="quantity-btn quantity-btn--decrease" data-action="decrease" aria-label="Disminuir cantidad de ${es(name)} ${es(size.ml)}ml" ${!available || displayQuantity <= 1 ? 'disabled' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <span class="quantity-value" aria-live="polite">${es(displayQuantity)}</span>
          <button type="button" class="quantity-btn quantity-btn--increase" data-action="increase" aria-label="Aumentar cantidad de ${es(name)} ${es(size.ml)}ml" ${!available || displayQuantity >= size.stock ? 'disabled' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
        </div>
        <div class="cart-item-total">
          <span class="cart-item-line-total">${available ? formatPrice(lineTotal) : '—'}</span>
          <button type="button" class="cart-item-remove" data-action="remove" aria-label="Eliminar ${es(name)} ${es(size.ml)}ml del pedido">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
    </li>
  `;
}

/**
 * Aviso flotante. Usa el mismo patrón visual que los avisos del sistema
 * (superficie alta + borde izquierdo de color, texto claro): el bloque
 * rojo saturado de Material rompía el dark+dorado (v3 §3.2). role=status
 * para que los lectores lo anuncien sin interrumpir.
 */
export function showToast(message: string, type: 'error' | 'success' = 'error'): void {
  const existing = document.querySelector('.cart-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'cart-toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  const accent = type === 'error' ? 'var(--color-error)' : 'var(--color-status-in-stock)';
  toast.style.cssText = `
    position:fixed;bottom:calc(24px + env(safe-area-inset-bottom, 0px));left:50%;transform:translateX(-50%);
    max-width:min(92vw,420px);padding:10px 16px;border-radius:2px;font-size:14px;z-index:2147483647;
    font-family:var(--font-family);line-height:1.4;text-align:center;
    color:${accent};
    background:var(--color-surface-container-high);
    border:var(--border-width) solid var(--color-outline-variant);
    border-left:3px solid ${accent};
    box-shadow:0 4px 12px rgba(0,0,0,.3);
    animation:toast-in .3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .3s'; }, 2500);
  setTimeout(() => toast.remove(), 3000);
}
