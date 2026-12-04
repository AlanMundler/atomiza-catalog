import { expect, test } from './test';

const LAYERING = 'layering/';

/**
 * El par estrella del hero/combinador es la primera combo curada con stock
 * (`dulce-con-filo`): Angham (ancla) + Hawas Tropical (acento).
 * Mismos ids que valida `src/test/unit/layering.test.ts`.
 */
const ANCHOR = 'angham';
const ACCENT = 'hawas-tropical';

async function readCart(page: import('@playwright/test').Page): Promise<{
  items: { perfumeId: string; size: { ml: number }; quantity: number }[];
}> {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem('atomiza-cart') || '{"items":[]}')
  );
}

test.describe('Layering: guía + combinador', () => {
  test('loads with the hero and the combinator served', async ({ page }) => {
    await page.goto(LAYERING);

    await expect(page.locator('h1')).toContainText('Layering: cómo combinar perfumes');
    await expect(page.locator('.ly-hero-actions')).toBeVisible();

    // El resultado del combinador viene servido (funciona sin JS): veredicto
    // del par estrella.
    await expect(page.locator('#ly-result .ly-verdict')).toContainText('Combinación fuerte');

    // Las combos curadas (crecen con la investigación): todas con dos botellas.
    const allCombos = page.locator('.ly-combo');
    const totalCombos = await allCombos.count();
    expect(totalCombos).toBeGreaterThanOrEqual(8);
    for (const card of await allCombos.all()) {
      await expect(card.locator('.ly-combo-pair img')).toHaveCount(2);
    }
  });

  test('two dupes of the same original are flagged and cannot be added', async ({ page }) => {
    await page.goto(LAYERING);

    // Odyssey Mega Man y Yeah! son los dos dupes de Y EDP: no es layering.
    await page.selectOption('#ly-a', 'odyssey-mega-man');
    await page.selectOption('#ly-b', 'yeah');
    await expect(page.locator('#ly-result .ly-verdict')).toContainText('Combiná con cuidado');
    await expect(page.locator('#ly-result .ly-reason')).toContainText(/mismo perfume original|duplica el aroma/i);
    await expect(page.locator('#ly-actions [data-combo-add]')).toBeDisabled();
  });

  test('changing the selects updates verdict and order live', async ({ page }) => {
    await page.goto(LAYERING);

    // Dos anclas densas → cuidado + dosis mínima honesta.
    await page.selectOption('#ly-a', 'ameer-al-oudh');
    await page.selectOption('#ly-b', 'asad-elixir');
    await expect(page.locator('#ly-result .ly-verdict')).toContainText('Combiná con cuidado');
    await expect(page).toHaveURL(/a=ameer-al-oudh&b=asad-elixir/);

    // Ancla + acento → el motor ordena la pareja (Ameer abajo).
    await page.selectOption('#ly-b', 'hawas-tropical');
    await expect(page.locator('#ly-result .ly-order li').first()).toContainText('Ameer Al Oudh');
    await expect(page.locator('#ly-result .ly-verdict')).not.toContainText('Combiná con cuidado');
  });

  test('"Agregar los dos" leaves 2 items in the cart and opens the drawer', async ({ page }) => {
    await page.goto(LAYERING);

    await page.locator('#ly-actions [data-combo-add]').click();

    await expect(page.locator('#cart-drawer .drawer--open')).toBeVisible();
    await page.waitForFunction(
      () => (JSON.parse(localStorage.getItem('atomiza-cart') || '{"items":[]}').items.length ?? 0) >= 2
    );
    const cart = await readCart(page);
    expect(cart.items).toHaveLength(2);
    expect(cart.items.map((i) => i.perfumeId).sort()).toEqual([ANCHOR, ACCENT].sort());
    expect(cart.items.every((i) => i.size.ml === 5 && i.quantity === 1)).toBe(true);
    await expect(page.locator('#cart-content .cart-item')).toHaveCount(2);
  });

  test('direct link ?a=…&b=… restores the selection and its verdict', async ({ page }) => {
    await page.goto(`${LAYERING}?a=hawas-tropical&b=ameer-al-oudh`);

    await expect(page.locator('#ly-a')).toHaveValue('hawas-tropical');
    await expect(page.locator('#ly-b')).toHaveValue('ameer-al-oudh');
    // El resultado corresponde al par del link (Ameer manda abajo).
    await expect(page.locator('#ly-result .ly-order li').first()).toContainText('Ameer Al Oudh');
    // Y el botón de agregar apunta a ese par.
    const add = page.locator('#ly-actions [data-combo-add]');
    await expect(add).toHaveAttribute('data-anchor', 'ameer-al-oudh');
    await expect(add).toHaveAttribute('data-accent', 'hawas-tropical');
  });

  test('invalid URL slugs fall back to the star combo', async ({ page }) => {
    await page.goto(`${LAYERING}?a=no-existe&b=tampoco`);

    await expect(page.locator('#ly-a')).toHaveValue(ANCHOR);
    await expect(page.locator('#ly-b')).toHaveValue(ACCENT);
    await expect(page.locator('#ly-result .ly-verdict')).toContainText('Combinación fuerte');
  });

  test('affinity meter shows the score with an accessible label', async ({ page }) => {
    await page.goto(LAYERING);

    // Par estrella: medidor con label accesible y texto visible "N/10".
    const meter = page.locator('#ly-result [data-affinity-meter]');
    await expect(meter).toHaveAttribute('aria-label', /Afinidad \d+\/10 · Combinación fuerte/);
    await expect(meter).toContainText('/10');
    await expect(meter.locator('.ly-tick--on').first()).toBeVisible();

    // Dos anclas densas → el medidor baja y pasa a rojo/cuidado.
    await page.selectOption('#ly-a', 'ameer-al-oudh');
    await page.selectOption('#ly-b', 'asad-elixir');
    await expect(meter).toHaveAttribute('aria-label', /Combiná con cuidado/);
  });

  test('the hero anchor reaches the combos section under the header', async ({ page }) => {
    await page.goto(LAYERING);

    await page.locator('.ly-hero-actions a[href="#combos"]').click();
    await page.waitForTimeout(900);
    const box = await page.evaluate(() => {
      const header = document.querySelector('.header')!.getBoundingClientRect();
      const h2 = document.querySelector('#combos h2')!.getBoundingClientRect();
      return { headerBottom: header.bottom, headingTop: h2.top };
    });
    expect(box.headingTop).toBeGreaterThanOrEqual(box.headerBottom - 1);
  });

  test('the curated pairs show 3 first and "ver más" expands them', async ({ page }) => {
    await page.goto(LAYERING);

    const visible = page.locator('.ly-combo:not([hidden])');
    const total = await page.locator('.ly-combo').count();
    await expect(visible).toHaveCount(Math.min(3, total));
    await expect(page.locator('.ly-filters')).toHaveCount(0);

    await page.locator('[data-show-more-btn]').click();
    await expect(visible).toHaveCount(total);
  });
});
