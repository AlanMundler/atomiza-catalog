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
    await expect(page.locator('label[for="catalog-sort"]')).toBeAttached();

    const options = await select.locator('option').evaluateAll((els) =>
      els.map((el) => el.getAttribute('value'))
    );
    expect(options).toEqual(['relevancia', 'precio-asc', 'precio-desc', 'nombre', 'novedades', 'populares']);

    const box = await select.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  test('no agrega una fila al toolbar en 375px (comparte línea con el buscador)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openDecants(page);

    const toolbar = page.locator('.catalog-toolbar');
    const withSort = (await toolbar.boundingBox())!.height;

    // Mismo DOM sin el select = baseline del toolbar previo a esta feature.
    await page.addStyleTag({ content: '.sort { display: none !important }' });
    const withoutSort = (await toolbar.boundingBox())!.height;
    expect(withSort - withoutSort).toBeLessThanOrEqual(50);

    // Y en la práctica van en la misma línea (misma y).
    await page.evaluate(() => document.querySelectorAll('.sort').forEach((el) => el.remove()));
    await page.reload({ waitUntil: 'networkidle' });
    const inputBox = (await page.locator('[data-search-input]').boundingBox())!;
    const selectBox = (await page.locator('[data-sort-select]').boundingBox())!;
    expect(Math.abs(inputBox.y - selectBox.y)).toBeLessThan(8);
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
