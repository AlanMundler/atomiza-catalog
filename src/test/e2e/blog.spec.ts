import { test, expect } from './test';

/**
 * Cobertura del blog que vende (UX v3 §3.7): relacionados como mini-cards con
 * precio que llevan a la ficha, y el CTA a mitad del post. Todo SSR, así que el
 * test solo verifica el HTML servido con la interacción mínima.
 */

test.describe('Blog', () => {
  test('el post muestra mini-cards con precio que llevan a la ficha', async ({ page }) => {
    await page.goto('blog/perfumes-para-el-calor-de-cordoba/');

    const cards = page.locator('.guia-card');
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);

    const first = cards.first();
    await expect(first).toHaveAttribute('href', /\/producto\/[a-z0-9-]+\/$/);
    await expect(first.locator('.guia-card-price')).toContainText('$');
    await expect(first.locator('.guia-card-name')).not.toBeEmpty();

    // El CTA de compra a mitad del post existe y apunta al catálogo.
    await expect(page.locator('.guia-midcta a[href$="/catalogo/decants/"]')).toBeVisible();
    await expect(page.locator('.guia-midcta a[href$="/quiz/"]')).toBeVisible();
  });

  test('el índice del blog ofrece el CTA al catálogo', async ({ page }) => {
    await page.goto('blog/');
    await expect(page.locator('a[href$="/catalogo/decants/"]').first()).toBeVisible();
  });
});
