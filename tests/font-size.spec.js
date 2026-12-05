// @ts-check
const { test, expect } = require('@playwright/test');

async function rootFontSize(page) {
  return page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
}

test.describe('Control de tamaño de letra en el encabezado', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/adoracion/hora-santa/');
    await page.evaluate(() => localStorage.removeItem('tup_font_step'));
    await page.reload();
    await expect(page.locator('.tup-font-size')).toBeVisible();
  });

  test('el control aparece en el encabezado con sus tres botones', async ({ page }) => {
    const group = page.locator('header.site-header .tup-font-size');
    await expect(group).toBeVisible();
    await expect(group.locator('.tup-font-minus')).toBeVisible();
    await expect(group.locator('.tup-font-reset')).toBeVisible();
    await expect(group.locator('.tup-font-plus')).toBeVisible();
    expect(await rootFontSize(page)).toBe(16);
  });

  test('A+ agranda la letra y A− la reduce, paso a paso', async ({ page }) => {
    await page.locator('.tup-font-plus').click();
    expect(await rootFontSize(page)).toBe(18);
    await page.locator('.tup-font-plus').click();
    expect(await rootFontSize(page)).toBe(20);
    await page.locator('.tup-font-minus').click();
    expect(await rootFontSize(page)).toBe(18);
  });

  test('el botón central regresa al tamaño original', async ({ page }) => {
    await page.locator('.tup-font-plus').click();
    await page.locator('.tup-font-plus').click();
    expect(await rootFontSize(page)).toBe(20);
    await page.locator('.tup-font-reset').click();
    expect(await rootFontSize(page)).toBe(16);
  });

  test('la elección se guarda y se aplica al recargar y en otra página', async ({ page }) => {
    await page.locator('.tup-font-plus').click();
    expect(await rootFontSize(page)).toBe(18);
    await page.reload();
    await expect(page.locator('.tup-font-size')).toBeVisible();
    expect(await rootFontSize(page)).toBe(18);
    await page.goto('/pasion/');
    await expect(page.locator('.tup-font-size')).toBeVisible();
    expect(await rootFontSize(page)).toBe(18);
  });

  test('con la letra al máximo no hay desborde horizontal a 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.locator('.tup-font-plus').click();
    await page.locator('.tup-font-plus').click();
    await page.locator('.tup-font-plus').click();
    expect(await rootFontSize(page)).toBe(22);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
