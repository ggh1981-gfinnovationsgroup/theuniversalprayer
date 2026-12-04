// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Hora Santa (audio) en Adoración', () => {
  test('la subpágina presenta el título y el reproductor de Soldados en Oración', async ({ page }) => {
    await page.goto('/adoracion/hora-santa/');
    await expect(page).toHaveTitle(/Hora Santa \(audio\)/);
    await expect(page.getByRole('heading', { name: 'Hora Santa (audio)', exact: true })).toBeVisible();
    const iframe = page.locator('#hsIframe');
    await expect(iframe).toHaveAttribute('src', /youtube\.com\/embed\/aY1VUeMAU1M/);
  });

  test('el crédito nombra a Soldados en Oración y enlaza a su canal', async ({ page }) => {
    await page.goto('/adoracion/hora-santa/');
    const credit = page.locator('.hs-credit[data-lang="es"]');
    await expect(credit).toBeVisible();
    await expect(credit).toContainText('Soldados en Oración');
    await expect(credit.locator('a[href="https://www.youtube.com/@SOLDADOS_EN_ORACION"]')).toBeVisible();
    await expect(credit).toContainText('Todo el mérito y los derechos pertenecen a su canal');
  });

  test('incluye la guía para rezar y la oración de cierre', async ({ page }) => {
    await page.goto('/adoracion/hora-santa/');
    await expect(page.locator('#como-rezar')).toContainText('Cómo rezar esta hora santa');
    await expect(page.locator('#oracion-cierre')).toContainText('Bendito y alabado seas, Jesús');
  });

  test('la página de Adoración enlaza a la Hora Santa desde arriba', async ({ page }) => {
    await page.goto('/adoracion/');
    const card = page.locator('a[href="/adoracion/hora-santa/"]').first();
    await expect(card).toBeVisible();
    await expect(card).toContainText('Hora Santa (audio)');
  });

  test('usa el encabezado estándar del sitio', async ({ page }) => {
    await page.goto('/adoracion/hora-santa/');
    const header = page.locator('header.site-header');
    await expect(header.locator('.logo-text')).toHaveText('The Universal Prayer');
    await expect(header.locator('#langToggle')).toBeVisible();
    await expect(header.locator('#hamburgerBtn')).toBeVisible();
  });

  test('el cambio de idioma muestra la versión en inglés', async ({ page }) => {
    await page.goto('/adoracion/hora-santa/');
    await page.locator('#langToggle').click();
    await expect(page.getByRole('heading', { name: 'Holy Hour (audio)', exact: true })).toBeVisible();
    await expect(page.locator('.hs-credit[data-lang="en"]')).toContainText('Soldados en Oración');
  });

  test('sin desborde horizontal a 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/adoracion/hora-santa/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
