import { test, expect } from './test';
import type { Page } from '@playwright/test';

const DECANTS = 'catalogo/decants/';

/** data-* de las cards visibles (display !== none), en orden de DOM. */
async function visibleAttr(page: Page, attr: string): Promise<string[]> {
  return page.$$eval(
    '.product-card',
    (cards, name) =>
      cards
        .filter((card) => (card as HTMLElement).style.display !== 'none')
        .map((card) => card.getAttribute(name) || ''),
    attr
  );
}

async function openDecants(page: Page): Promise<void> {
  await page.goto(DECANTS);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.product-card:visible').first()).toBeVisible();
}

async function setSort(page: Page, value: string): Promise<void> {
  await page.selectOption('[data-sort-select]', value);
}

test.describe('Catálogo: Ordenar por', () => {
  test('el control existe, es accesible y mide 44px', async ({ page }) => {
    await openDecants(page);
    const select = page.locator('[data-sort-select]');
    await expect(select).toBeVisible();
    await expect(select).toHaveId('catalog-sort');
    // NOMBRE ACCESIBLE: el label visualmente-oculto es la accessible name.
    await expect(page.getByLabel('Ordenar perfumes por')).toHaveCount(1);
    // Cada option conserva la descripción completa para lectores.
    const ariaLabels = await select.locator('option').evaluateAll((els) =>
      els.map((el) => el.getAttribute('aria-label'))
    );
    expect(ariaLabels).toEqual([
      'Relevancia (orden sugerido)',
      'Precio: menor a mayor',
      'Precio: mayor a menor',
      'Nombre (A–Z)',
      'Novedades (más recientes primero)',
      'Popularidad (más votados primero)',
    ]);

    const options = await select.locator('option').evaluateAll((els) =>
      els.map((el) => el.getAttribute('value'))
    );
    expect(options).toEqual(['relevancia', 'precio-asc', 'precio-desc', 'nombre', 'novedades', 'populares']);

    const box = await select.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  for (const width of [375, 320]) {
    test(`en ${width}px comparte línea, no engrosa el sticky y las 6 opciones se leen completas`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await openDecants(page);

      const toolbar = page.locator('.catalog-toolbar');
      const withSort = (await toolbar.boundingBox())!.height;

      // Misma línea que el buscador (antes de ocultar el select, que pasaría
      // a no tener caja).
      const inputBox = (await page.locator('[data-search-input]').boundingBox())!;
      const selectBox = (await page.locator('[data-sort-select]').boundingBox())!;
      expect(Math.abs(inputBox.y - selectBox.y)).toBeLessThan(8);
      // El buscador conserva un ancho usable.
      expect(inputBox.width).toBeGreaterThanOrEqual(130);

      // Las 6 opciones, cerradas, sin elipsis: el texto (en mayúsculas, con
      // el tracking efectivo) debe caber en el ancho del select menos sus
      // paddings (a la derecha vive el chevron). Antes de ocultar el control.
      await page.evaluate(() => document.fonts.ready);
      const fits = await page.evaluate(() => {
        const sel = document.querySelector('[data-sort-select]') as HTMLSelectElement;
        const cs = getComputedStyle(sel);
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const tracking = parseFloat(cs.letterSpacing) || 0;
        const canvasSupportsTracking = 'letterSpacing' in ctx;
        if (canvasSupportsTracking) {
          (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking}px`;
        }
        const avail = sel.getBoundingClientRect().width - parseFloat(cs.paddingRight) - parseFloat(cs.paddingLeft);
        return [...sel.options].map((o) => {
          const label = (o.textContent || '').trim().toUpperCase();
          const w =
            ctx.measureText(label).width +
            (canvasSupportsTracking ? 0 : label.length * tracking);
          return { label, text: Math.round(w), avail: Math.round(avail), fits: w <= avail };
        });
      });
      expect(fits.map((f) => f.label)).toEqual([
        'RELEVANCIA', 'PRECIO ↑', 'PRECIO ↓', 'NOMBRE A–Z', 'NOVEDADES', 'POPULARES',
      ]);
      for (const option of fits) {
        expect(option.fits, `la opción "${option.label}" se corta: ${option.text} > ${option.avail}px`).toBe(true);
      }

      await page.addStyleTag({ content: '.sort { display: none !important }' });
      const withoutSort = (await toolbar.boundingBox())!.height;
      // Misma línea: el select no puede sumar más de 10px al sticky.
      expect(withSort - withoutSort).toBeLessThanOrEqual(10);
    });
  }

  for (const width of [1024, 1280, 1440]) {
    test(`en ${width}px: buscador con placeholder completo, orden de hermano y la barra no crece`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDecants(page);

      const toolbar = page.locator('.catalog-toolbar');
      const withSort = (await toolbar.boundingBox())!.height;

      const inputBox = (await page.locator('[data-search-input]').boundingBox())!;
      const selectBox = (await page.locator('[data-sort-select]').boundingBox())!;
      // Ancho cómodo y placeholder entero ("Buscar perfume o marca...").
      expect(inputBox.width).toBeGreaterThanOrEqual(280);
      await page.evaluate(() => document.fonts.ready);
      const placeholderFits = await page.evaluate(() => {
        const input = document.querySelector('[data-search-input]') as HTMLInputElement;
        const cs = getComputedStyle(input);
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const w = ctx.measureText(input.placeholder).width;
        const avail = input.getBoundingClientRect().width
          - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        return { w: Math.round(w), avail: Math.round(avail) };
      });
      expect(
        placeholderFits.w <= placeholderFits.avail,
        `placeholder ${placeholderFits.w}px no entra en ${placeholderFits.avail}px`
      ).toBe(true);

      // Filtros a la izquierda (pegados al borde del container) y el grupo
      // buscador+orden pegado a la derecha: la distancia entre grupos es el
      // espacio sobrante, con el select cerrando la fila.
      const filtersBox = (await page.locator('.toolbar-filters').boundingBox())!;
      const rowBox = (await page.locator('.toolbar-content').boundingBox())!;
      const rightGroupLeft = Math.min(inputBox.x, selectBox.x);
      expect(filtersBox.x - rowBox.x).toBeLessThan(4);
      expect(rowBox.x + rowBox.width - (selectBox.x + selectBox.width)).toBeLessThan(4);
      expect(rightGroupLeft - (filtersBox.x + filtersBox.width)).toBeGreaterThanOrEqual(16);

      // Misma línea y altura del select sin crecer la fila.
      expect(Math.abs(inputBox.y - selectBox.y)).toBeLessThan(8);
      expect(selectBox.height).toBeGreaterThanOrEqual(44);

      // Sin recortar nada, las 6 opciones se leen completas (desktop: 14px,
      // no mayúsculas; el select dimensiona por la opción más ancha).
      const fits = await page.evaluate(() => {
        const sel = document.querySelector('[data-sort-select]') as HTMLSelectElement;
        const cs = getComputedStyle(sel);
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const tracking = parseFloat(cs.letterSpacing) || 0;
        const supports = 'letterSpacing' in ctx;
        if (supports) {
          (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking}px`;
        }
        const avail =
          sel.getBoundingClientRect().width - parseFloat(cs.paddingRight) - parseFloat(cs.paddingLeft);
        return [...sel.options].map((o) => {
          const raw = (o.textContent || '').trim();
          const label = cs.textTransform === 'uppercase' ? raw.toUpperCase() : raw;
          const w = ctx.measureText(label).width + (supports ? 0 : label.length * tracking);
          return { label, text: Math.round(w), avail: Math.round(avail), fits: w <= avail };
        });
      });
      expect(fits.map((f) => f.label)).toEqual([
        'Relevancia', 'Precio ↑', 'Precio ↓', 'Nombre A–Z', 'Novedades', 'Populares',
      ]);
      for (const option of fits) {
        expect(option.fits, `la opción "${option.label}" se corta: ${option.text} > ${option.avail}px`).toBe(true);
      }

      // La barra no crece por el select: ocultarlo no debe bajar >8 px.
      await page.addStyleTag({ content: '.sort { display: none !important }' });
      const withoutSort = (await toolbar.boundingBox())!.height;
      expect(Math.abs(withSort - withoutSort)).toBeLessThanOrEqual(8);
    });
  }

  test('teclado: foco + ArrowDown cambia el criterio, la URL y el orden', async ({ page }) => {
    await openDecants(page);
    await page.locator('[data-sort-select]').focus();
    await page.keyboard.press('ArrowDown');

    await expect(page.locator('[data-sort-select]')).toHaveValue('precio-asc');
    await expect(page).toHaveURL(/orden=precio-asc/);
    const prices = (await visibleAttr(page, 'data-price'))
      .filter((p) => p !== '')
      .map(Number);
    expect(prices.length).toBeGreaterThan(2);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('precio-asc: ordena las visibles por data-price y empuja ?orden=', async ({ page }) => {
    await openDecants(page);
    await setSort(page, 'precio-asc');

    await expect(page).toHaveURL(/orden=precio-asc/);
    const prices = (await visibleAttr(page, 'data-price'))
      .filter((p) => p !== '')
      .map(Number);
    expect(prices.length).toBeGreaterThan(2);
    const asc = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(asc);
    // Consigna explícita: los dos primeros visibles salen ordenados.
    const firstTwo = await visibleAttr(page, 'data-price');
    expect(Number(firstTwo[0])).toBeLessThanOrEqual(Number(firstTwo[1]));
  });

  test('novedades: data-added-at descendente, sin fecha al final', async ({ page }) => {
    await openDecants(page);
    await setSort(page, 'novedades');
    await expect(page).toHaveURL(/orden=novedades/);

    const dates = await visibleAttr(page, 'data-added-at');
    expect(dates.length).toBeGreaterThan(2);
    // Todas las fechas (no vacías) van antes que los vacíos.
    const firstEmpty = dates.findIndex((d) => d === '');
    if (firstEmpty !== -1) {
      expect(dates.slice(firstEmpty).every((d) => d === '')).toBe(true);
    }
    const filled = dates.filter((d) => d !== '');
    const desc = [...filled].sort((a, b) => b.localeCompare(a));
    expect(filled).toEqual(desc);
  });

  test('nombre: A–Z sobre data-name de las visibles', async ({ page }) => {
    await openDecants(page);
    await setSort(page, 'nombre');
    await expect(page).toHaveURL(/orden=nombre/);

    const names = await visibleAttr(page, 'data-name');
    expect(names.length).toBeGreaterThan(2);
    const sorted = [...names].sort((a, b) => a.localeCompare(b, 'es'));
    expect(names).toEqual(sorted);
  });

  test('populares: sin votos no rompe (ausentes al final)', async ({ page }) => {
    await openDecants(page);
    await setSort(page, 'populares');
    await expect(page).toHaveURL(/orden=populares/);

    const votes = await visibleAttr(page, 'data-votes');
    expect(votes.length).toBeGreaterThan(0);
    const firstEmpty = votes.findIndex((v) => v === '');
    if (firstEmpty !== -1) {
      expect(votes.slice(firstEmpty).every((v) => v === '')).toBe(true);
    }
    const filled = votes.filter((v) => v !== '').map(Number);
    const desc = [...filled].sort((a, b) => b - a);
    expect(filled).toEqual(desc);
  });

  test('la URL ?orden= manda al cargar (sin tocar el select)', async ({ page }) => {
    await page.goto(`${DECANTS}?orden=precio-desc`);
    await page.waitForLoadState('networkidle');

    await expect(page.locator('[data-sort-select]')).toHaveValue('precio-desc');
    const prices = (await visibleAttr(page, 'data-price'))
      .filter((p) => p !== '')
      .map(Number);
    const desc = [...prices].sort((a, b) => b - a);
    expect(prices).toEqual(desc);
  });

  test('combina con filtro: las ocultas quedan ocultas y el orden solo afecta visibles', async ({ page }) => {
    await openDecants(page);
    await page.click('button[data-filter="masculino"]');
    const beforeVisible = await visibleAttr(page, 'data-gender');
    expect(beforeVisible.length).toBeGreaterThan(0);

    await setSort(page, 'nombre');
    const afterVisible = await visibleAttr(page, 'data-gender');
    expect(afterVisible).toEqual(beforeVisible); // mismo set, reordenado

    const names = await visibleAttr(page, 'data-name');
    const sorted = [...names].sort((a, b) => a.localeCompare(b, 'es'));
    expect(names).toEqual(sorted);
  });

  test('back/forward (popstate) restaura el criterio y el orden', async ({ page }) => {
    await openDecants(page);
    const relevanceFirst = (await visibleAttr(page, 'data-name'))[0];

    await setSort(page, 'nombre');
    await expect(page).toHaveURL(/orden=nombre/);

    await page.goBack();
    await expect(page).not.toHaveURL(/orden=/);
    await expect(page.locator('[data-sort-select]')).toHaveValue('relevancia');
    // El orden SSR vuelve (baseline capturado), no queda el alfabético.
    expect((await visibleAttr(page, 'data-name'))[0]).toBe(relevanceFirst);
  });

  test('quick-add sigue funcionando después de ordenar', async ({ page }) => {
    await openDecants(page);
    await setSort(page, 'precio-asc');

    const firstAdd = page.locator('.product-card:visible [data-quick-add]').first();
    await expect(firstAdd).toBeVisible();
    await firstAdd.click();
    await expect(page.locator('#cart-drawer .drawer--open')).toBeVisible();

    const cart = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('atomiza-cart') || '{"items":[]}')
    );
    expect(cart.items).toHaveLength(1);
  });
});
