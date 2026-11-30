import { describe, it, expect } from 'vitest';
import { formatPrice, generateOrderText, escapeHtml, resolveCartItems, cartTotals, orderBrief } from '@/utils/formatters';
import type { CartItem, Perfume } from '@/data/types';
import type { ResolvedCartItem, DeliveryKey, PaymentKey } from '@/utils/formatters';

describe('formatters', () => {
  describe('formatPrice', () => {
    it('formats price with ARS currency symbol and thousand separators', () => {
      expect(formatPrice(15000)).toBe('$15.000');
      expect(formatPrice(32000)).toBe('$32.000');
      expect(formatPrice(55000)).toBe('$55.000');
      expect(formatPrice(1000)).toBe('$1.000');
      expect(formatPrice(1000000)).toBe('$1.000.000');
    });

    it('handles zero price', () => {
      expect(formatPrice(0)).toBe('$0');
    });

    it('handles prices without thousands', () => {
      expect(formatPrice(500)).toBe('$500');
    });

    it('does not render NaN for invalid prices', () => {
      expect(formatPrice(NaN)).toBe('$—');
    });
  });

  describe('escapeHtml', () => {
    it('escapes HTML-sensitive characters', () => {
      expect(escapeHtml(`<img src=x onerror="alert(1)">`)).toBe(
        '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
      );
      expect(escapeHtml(`a'b`)).toBe(`a&#39;b`);
      expect(escapeHtml(null)).toBe('');
    });
  });

  describe('generateOrderText (WhatsApp channel)', () => {
    const perfume: Perfume = {
      id: 'tobacco-vanille',
      slug: 'tobacco-vanille',
      brand: 'Tom Ford',
      name: 'Tobacco Vanille',
      gender: 'unisex',
      olfactoryFamily: 'Amaderada Especiada',
      description: 'Rich, warm, iconic...',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [{ ml: 5, price: 32000, stock: 2 }],
      featured: true
    };

    const perfumesMap = new Map([['tobacco-vanille', perfume]]);

    it('uses the live catalog price over a stale snapshot', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 1, stock: 2 }, quantity: 1 }
      ];
      const result = generateOrderText({ items, perfumes: perfumesMap, customerName: 'Test', contact: 'Test' });
      expect(result).toContain('$32.000');
      expect(result).not.toContain('$1');
    });

    it('includes a correct WhatsApp footer', () => {
      const result = generateOrderText({ items: [], perfumes: perfumesMap, customerName: 'Test', contact: 'Test', channel: 'whatsapp' });
      expect(result).toContain('Enviar por WhatsApp a ΛTOMIZΛ');
      expect(result).not.toContain('@atomiza.cba');
    });
  });

  describe('resolveCartItems', () => {
    const perfume: Perfume = {
      id: 'tobacco-vanille',
      slug: 'tobacco-vanille',
      brand: 'Tom Ford',
      name: 'Tobacco Vanille',
      gender: 'unisex',
      olfactoryFamily: 'Amaderada Especiada',
      description: 'Rich, warm, iconic...',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [
        { ml: 5, price: 32000, stock: 2 }
      ],
      featured: true
    };

    const perfumesMap = new Map([['tobacco-vanille', perfume]]);

    it('uses the live price and stock over a stale snapshot', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 1, stock: 99 }, quantity: 1 }
      ];
      const [resolved] = resolveCartItems(items, perfumesMap);
      expect(resolved.available).toBe(true);
      expect(resolved.size.price).toBe(32000);
      expect(resolved.size.stock).toBe(2);
    });

    it('clamps quantity to the live stock', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 32000, stock: 2 }, quantity: 7 }
      ];
      const [resolved] = resolveCartItems(items, perfumesMap);
      expect(resolved.quantity).toBe(2);
      expect(resolved.requestedQuantity).toBe(7);
    });

    it('marks out-of-stock perfumes as unavailable', () => {
      const outOfStock: Perfume = {
        ...perfume,
        sizes: [{ ml: 5, price: 32000, stock: 0 }]
      };
      const map = new Map([['tobacco-vanille', outOfStock]]);
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 32000, stock: 0 }, quantity: 1 }
      ];
      const [resolved] = resolveCartItems(items, map);
      expect(resolved.available).toBe(false);
      expect(resolved.quantity).toBe(0);
    });

    it('marks unknown perfumes as unavailable keeping the snapshot size', () => {
      const items: CartItem[] = [
        { perfumeId: 'no-existe', size: { ml: 5, price: 6000, stock: 10 }, quantity: 1 }
      ];
      const [resolved] = resolveCartItems(items, perfumesMap);
      expect(resolved.perfume).toBeNull();
      expect(resolved.available).toBe(false);
      expect(resolved.size.ml).toBe(5);
    });

    it('marks the item unavailable when the requested ml no longer exists (no silent remap)', () => {
      const items = [
        { perfumeId: 'tobacco-vanille', size: { ml: 99, price: 1, stock: 1 }, quantity: 1 }
      ] as unknown as CartItem[];
      const [resolved] = resolveCartItems(items, perfumesMap);
      expect(resolved.available).toBe(false);
      expect(resolved.quantity).toBe(0);
      // Se conserva el talle pedido para mostrarlo, no se factura otro.
      expect(resolved.size.ml).toBe(99);
    });

    it('normalizes invalid quantities to 1', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 32000, stock: 2 }, quantity: 0 },
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 32000, stock: 2 }, quantity: NaN }
      ];
      const resolved = resolveCartItems(items, perfumesMap);
      expect(resolved[0].requestedQuantity).toBe(1);
      expect(resolved[1].requestedQuantity).toBe(1);
    });
  });

  describe('generateOrderText (out-of-stock handling)', () => {
    const inStock: Perfume = {
      id: 'tobacco-vanille',
      slug: 'tobacco-vanille',
      brand: 'Tom Ford',
      name: 'Tobacco Vanille',
      gender: 'unisex',
      olfactoryFamily: 'Amaderada Especiada',
      description: 'Rich, warm, iconic...',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [{ ml: 5, price: 32000, stock: 2 }],
      featured: true
    };

    const outOfStock: Perfume = {
      ...inStock,
      id: 'hawas-black',
      slug: 'hawas-black',
      brand: 'Rasasi',
      name: 'Hawas Black',
      sizes: [{ ml: 5, price: 10000, stock: 0 }]
    };

    const perfumesMap = new Map([
      ['tobacco-vanille', inStock],
      ['hawas-black', outOfStock]
    ]);

    it('excludes out-of-stock items from the detail and the total', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 32000, stock: 2 }, quantity: 1 },
        { perfumeId: 'hawas-black', size: { ml: 5, price: 10000, stock: 0 }, quantity: 1 }
      ];
      const result = generateOrderText({ items, perfumes: perfumesMap, customerName: 'Test', contact: 'Test' });
      expect(result).toContain('• Tom Ford - Tobacco Vanille (5ml) x1 — $32.000');
      expect(result).not.toContain('Hawas Black');
      expect(result).toContain('💰 TOTAL: $32.000');
      expect(result).toContain('⚠️ Un perfume quedó sin stock y no se incluyó.');
    });

    it('clamps quantity to live stock in the order text', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 32000, stock: 2 }, quantity: 5 }
      ];
      const result = generateOrderText({ items, perfumes: perfumesMap, customerName: 'Test', contact: 'Test' });
      expect(result).toContain('x2 — $64.000');
      expect(result).toContain('💰 TOTAL: $64.000');
    });
  });

  describe('generateOrderText (Instagram channel)', () => {
    const mockPerfume1: Perfume = {
      id: 'tobacco-vanille',
      slug: 'tobacco-vanille',
      brand: 'Tom Ford',
      name: 'Tobacco Vanille',
      gender: 'unisex',
      olfactoryFamily: 'Amaderada Especiada',
      description: 'Rich, warm, iconic...',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [
        { ml: 5, price: 32000, stock: 2 }
      ],
      featured: true
    };

    const mockPerfume2: Perfume = {
      id: 'baccarat-rouge-540',
      slug: 'baccarat-rouge-540',
      brand: 'Maison Francis Kurkdjian',
      name: 'Baccarat Rouge 540',
      gender: 'unisex',
      olfactoryFamily: 'Ambarina Floral',
      description: 'Luminous and sophisticated...',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [
        { ml: 5, price: 42000, stock: 3 }
      ],
      featured: true
    };

    const cartItems: CartItem[] = [
      {
        perfumeId: 'tobacco-vanille',
        size: { ml: 5, price: 32000, stock: 2 },
        quantity: 2
      },
      {
        perfumeId: 'baccarat-rouge-540',
        size: { ml: 5, price: 42000, stock: 3 },
        quantity: 1
      }
    ];

    const perfumesMap = new Map([
      ['tobacco-vanille', mockPerfume1],
      ['baccarat-rouge-540', mockPerfume2]
    ]);

    it('generates correct Instagram order text with all sections', () => {
      const result = generateOrderText({ items: cartItems, perfumes: perfumesMap, customerName: 'Juan Pérez', contact: '+54 9 11 1234-5678', channel: 'instagram' });

      expect(result).toContain('📦 NUEVO PEDIDO - ΛTOMIZΛ');
      expect(result).toContain('👤 Cliente: Juan Pérez');
      expect(result).toContain('📱 Contacto: +54 9 11 1234-5678');
      expect(result).toContain('🛍️ DETALLE:');
      expect(result).toContain('• Tom Ford - Tobacco Vanille (5ml) x2 — $64.000');
      expect(result).toContain('• Maison Francis Kurkdjian - Baccarat Rouge 540 (5ml) x1 — $42.000');
      // 3 decants comprables = 1 tridente automático.
      expect(result).toContain('💰 SUBTOTAL: $106.000');
      expect(result).toContain('🎁 DESCUENTO TRIDENTE (1 tridente): -$2.000');
      expect(result).toContain('💰 TOTAL: $104.000');
      // Entrega y pago por default (preseleccionados en el modal): siempre
      // viajan las dos líneas, ya no existe "A coordinar".
      expect(result).toContain('🚚 Entrega: Retiro en mano (Córdoba)');
      expect(result).toContain('💳 Pago: Efectivo');
      expect(result).not.toContain('A coordinar');
      expect(result).toContain('Enviar a @atomiza.cba por Instagram DM');
    });

    // Fija el output COMPLETO de un caso típico (carrito con tridente,
    // canal Instagram): si el texto del pedido cambia sin querer, este
    // test rompe en vez de diferir silenciosamente.
    it('snapshot: el texto del pedido típico queda byte a byte igual', () => {
      const result = generateOrderText({ items: cartItems, perfumes: perfumesMap, customerName: 'Juan Pérez', contact: '+54 9 11 1234-5678', channel: 'instagram' });
      expect(result).toBe(
        '📦 NUEVO PEDIDO - ΛTOMIZΛ\n' +
        '\n' +
        '👤 Cliente: Juan Pérez\n' +
        '📱 Contacto: +54 9 11 1234-5678\n' +
        '\n' +
        '🛍️ DETALLE:\n' +
        '• Tom Ford - Tobacco Vanille (5ml) x2 — $64.000\n' +
        '• Maison Francis Kurkdjian - Baccarat Rouge 540 (5ml) x1 — $42.000\n' +
        '\n' +
        '💰 SUBTOTAL: $106.000\n' +
        '🎁 DESCUENTO TRIDENTE (1 tridente): -$2.000\n' +
        '\n' +
        '💰 TOTAL: $104.000\n' +
        '\n' +
        '🚚 Entrega: Retiro en mano (Córdoba)\n' +
        '💳 Pago: Efectivo\n' +
        '\n' +
        '—\n' +
        'Enviar a @atomiza.cba por Instagram DM'
      );
    });

    it('handles empty cart', () => {
      const result = generateOrderText({ items: [], perfumes: perfumesMap, customerName: 'Test', contact: 'Test', channel: 'instagram' });
      expect(result).toContain('💰 TOTAL: $0');
    });

    it('calculates totals correctly for multiple quantities', () => {
      const items: CartItem[] = [
        { perfumeId: 'tobacco-vanille', size: { ml: 5, price: 15000, stock: 5 }, quantity: 3 }
      ];
      const result = generateOrderText({ items, perfumes: perfumesMap, customerName: 'Test', contact: 'Test', channel: 'instagram' });
      expect(result).toContain('x2');
      expect(result).toContain('$64.000');
    });
  });

  describe('generateOrderText (descuento tridente automático)', () => {
    const sixPack: Perfume = {
      id: 'six-pack',
      slug: 'six-pack',
      brand: 'Lattafa',
      name: 'Six Pack',
      gender: 'unisex',
      olfactoryFamily: 'Oriental',
      description: 'Seis decants.',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [{ ml: 5, price: 6000, stock: 10 }],
      featured: false
    };
    const map = new Map([['six-pack', sixPack]]);

    it('descuenta 1 tridente con 3 decants', () => {
      const items: CartItem[] = [
        { perfumeId: 'six-pack', size: { ml: 5, price: 6000, stock: 10 }, quantity: 3 }
      ];
      const result = generateOrderText({ items, perfumes: map, customerName: 'Test', contact: 'Test' });
      expect(result).toContain('💰 SUBTOTAL: $18.000');
      expect(result).toContain('🎁 DESCUENTO TRIDENTE (1 tridente): -$2.000');
      expect(result).toContain('💰 TOTAL: $16.000');
    });

    it('descuenta $6.000 con 6 decants ($1.000 por decant)', () => {
      const items: CartItem[] = [
        { perfumeId: 'six-pack', size: { ml: 5, price: 6000, stock: 10 }, quantity: 6 }
      ];
      const result = generateOrderText({ items, perfumes: map, customerName: 'Test', contact: 'Test' });
      expect(result).toContain('💰 SUBTOTAL: $36.000');
      expect(result).toContain('🎁 DESCUENTO TRIDENTE (2 tridentes): -$6.000');
      expect(result).toContain('💰 TOTAL: $30.000');
    });

    it('no muestra descuento con 2 decants', () => {
      const items: CartItem[] = [
        { perfumeId: 'six-pack', size: { ml: 5, price: 6000, stock: 10 }, quantity: 2 }
      ];
      const result = generateOrderText({ items, perfumes: map, customerName: 'Test', contact: 'Test' });
      expect(result).toContain('💰 TOTAL: $12.000');
      expect(result).not.toContain('DESCUENTO TRIDENTE');
      expect(result).not.toContain('SUBTOTAL');
    });
  });

  describe('generateOrderText (entrega y pago)', () => {
    const sixPack: Perfume = {
      id: 'six-pack',
      slug: 'six-pack',
      brand: 'Lattafa',
      name: 'Six Pack',
      gender: 'unisex',
      olfactoryFamily: 'Oriental',
      description: 'Seis decants.',
      notes: { top: [], heart: [], base: [] },
      images: [],
      sizes: [{ ml: 5, price: 6000, stock: 10 }],
      featured: false
    };
    const map = new Map([['six-pack', sixPack]]);
    const items: CartItem[] = [
      { perfumeId: 'six-pack', size: { ml: 5, price: 6000, stock: 10 }, quantity: 1 }
    ];
    const base = { items, perfumes: map, customerName: 'Test', contact: 'Test' };

    it('default (sin delivery ni payment): retiro + efectivo, preseleccionados en el modal', () => {
      const result = generateOrderText(base);
      expect(result).toContain('🚚 Entrega: Retiro en mano (Córdoba)');
      expect(result).toContain('💳 Pago: Efectivo');
      // El mensaje ya no tiene placeholders de "a coordinar".
      expect(result).not.toContain('📍 Envío: [A coordinar]');
      expect(result).not.toContain('[Transferencia / Efectivo / A coordinar]');
    });

    it("'retiro' explícito es idéntico al default", () => {
      expect(generateOrderText({ ...base, delivery: 'retiro', payment: 'efectivo' })).toBe(
        generateOrderText(base)
      );
    });

    // Los 4 combos del modal (entrega × pago): cada uno fija sus dos líneas.
    const combos: Array<{
      name: string;
      delivery: DeliveryKey;
      payment: PaymentKey;
      deliveryLine: string;
      paymentLine: string;
    }> = [
      {
        name: 'retiro + efectivo',
        delivery: 'retiro', payment: 'efectivo',
        deliveryLine: '🚚 Entrega: Retiro en mano (Córdoba)',
        paymentLine: '💳 Pago: Efectivo',
      },
      {
        name: 'retiro + transferencia',
        delivery: 'retiro', payment: 'transferencia',
        deliveryLine: '🚚 Entrega: Retiro en mano (Córdoba)',
        paymentLine: '💳 Pago: Transferencia',
      },
      {
        name: 'uber + efectivo',
        delivery: 'uber', payment: 'efectivo',
        deliveryLine: '🚚 Entrega: Envío por Uber',
        paymentLine: '💳 Pago: Efectivo',
      },
      {
        name: 'uber + transferencia',
        delivery: 'uber', payment: 'transferencia',
        deliveryLine: '🚚 Entrega: Envío por Uber',
        paymentLine: '💳 Pago: Transferencia',
      },
    ];

    for (const combo of combos) {
      it(`combo ${combo.name}: ambas líneas exactas`, () => {
        const result = generateOrderText({
          ...base,
          delivery: combo.delivery,
          payment: combo.payment,
        });
        expect(result.split('\n')).toContain(combo.deliveryLine);
        expect(result.split('\n')).toContain(combo.paymentLine);
      });
    }

    it('una clave de entrega inválida (storage tocado a mano) cae al default sin imprimir undefined', () => {
      const result = generateOrderText({ ...base, delivery: 'heliportero' as never });
      expect(result).toContain('🚚 Entrega: Retiro en mano (Córdoba)');
      expect(result).not.toContain('undefined');
    });

    it('una clave de pago inválida cae al default sin imprimir undefined', () => {
      const result = generateOrderText({ ...base, payment: 'bitcoin' as never });
      expect(result).toContain('💳 Pago: Efectivo');
      expect(result).not.toContain('undefined');
    });
  });

  describe('cartTotals', () => {
    const ok = (quantity: number, price = 6000): ResolvedCartItem => ({
      perfumeId: 'x', perfume: null,
      size: { ml: 5, price, stock: 10 },
      requestedQuantity: quantity, quantity, available: true,
    });
    const out = (): ResolvedCartItem => ({
      perfumeId: 'y', perfume: null,
      size: { ml: 5, price: 6000, stock: 0 },
      requestedQuantity: 1, quantity: 0, available: false,
    });

    it('suma subtotal y descuenta el tridente con 3', () => {
      expect(cartTotals([ok(1), ok(1), ok(1)])).toEqual({
        orderableCount: 3, subtotal: 18000, discount: 2000, total: 16000, tridentes: 1,
      });
    });

    it('sin tridente no descuenta', () => {
      expect(cartTotals([ok(2)])).toEqual({
        orderableCount: 2, subtotal: 12000, discount: 0, total: 12000, tridentes: 0,
      });
    });

    it('ignora los no disponibles en subtotal y cuenta', () => {
      expect(cartTotals([ok(3), out()])).toEqual({
        orderableCount: 3, subtotal: 18000, discount: 2000, total: 16000, tridentes: 1,
      });
    });

    it('el frasco suma al subtotal pero no completa tridentes', () => {
      const bottle: ResolvedCartItem = {
        perfumeId: 'z', perfume: null,
        size: { ml: 100, price: 100000, stock: 1 },
        requestedQuantity: 1, quantity: 1, available: true,
      };
      expect(cartTotals([ok(1), ok(1), bottle])).toEqual({
        orderableCount: 2, subtotal: 112000, discount: 0, total: 112000, tridentes: 0,
      });
    });
  });

  describe('orderBrief (resumen legible del modal, gate Paso 2 #1)', () => {
    const decant = (quantity: number, price = 6000): ResolvedCartItem => ({
      perfumeId: 'd', perfume: null,
      size: { ml: 5, price, stock: 10 },
      requestedQuantity: quantity, quantity, available: true,
    });
    const bottle = (quantity: number, price = 80000): ResolvedCartItem => ({
      perfumeId: 'b', perfume: null,
      size: { ml: 100, price, stock: 1 },
      requestedQuantity: quantity, quantity, available: true,
    });
    const out = (): ResolvedCartItem => ({
      perfumeId: 'o', perfume: null,
      size: { ml: 5, price: 6000, stock: 0 },
      requestedQuantity: 1, quantity: 0, available: false,
    });

    it('sin descuento: cuenta unidades y muestra solo el total', () => {
      expect(orderBrief([decant(1)])).toEqual({ line: '1 producto · $6.000', note: null });
      expect(orderBrief([decant(2)]).line).toBe('2 productos · $12.000');
    });

    it('con tridente: muestra la resta', () => {
      expect(orderBrief([decant(1), decant(1), decant(1)]).line)
        .toBe('3 productos · $18.000 − $2.000 = $16.000');
    });

    it('con un ítem sin stock: no lo cuenta y avisa', () => {
      const r = orderBrief([decant(1), out()]);
      expect(r.line).toBe('1 producto · $6.000');
      expect(r.note).toBe('1 quedó sin stock y no se cuenta');
      const r2 = orderBrief([decant(1), out(), out()]);
      expect(r2.note).toBe('2 quedaron sin stock y no se cuentan');
    });

    it('MIXTO decant + frasco: "2 productos" (el conteo NO es el de tridente)', () => {
      // Bug del gate: orderableCount cuenta solo decants (1) pero el total
      // incluye el frasco; el brief debe decir 2, coherente con $86.000.
      const r = orderBrief([decant(1), bottle(1)]);
      expect(r.line).toBe('2 productos · $86.000');
      expect(r.line).not.toMatch(/^1 producto/);
    });

    it('todo sin stock: línea vacía (el modal oculta el brief)', () => {
      expect(orderBrief([out(), out()])).toEqual({ line: '', note: null });
    });
  });
});
