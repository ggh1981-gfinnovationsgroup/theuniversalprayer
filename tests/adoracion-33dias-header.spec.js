// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('33 Días de Adoración: encabezado estándar', () => {
  test('usa el encabezado estándar del sitio', async ({ page }) => {
    await page.goto('/adoracion/33dias/');
    const header = page.locator('header.site-header');
    await expect(header.locator('.logo-text')).toHaveText('The Universal Prayer');
    await expect(header.locator('a.site-logo')).toHaveAttribute('href', '/');
    await expect(header.locator('#langToggle')).toBeVisible();
    await expect(header.locator('#hamburgerBtn')).toBeVisible();
    await expect(header.locator('.hamburger-btn')).toHaveCount(0);
    await expect(header.locator('.header-controls')).toHaveCount(0);
  });

  test('el botón de idioma sigue funcionando con el encabezado estándar', async ({ page }) => {
    await page.goto('/adoracion/33dias/');
    await page.locator('#langToggle').click();
    await expect(page.locator('#langLabel')).toHaveText('ES');
    await expect(page.locator('.a33-hero-title[data-lang="en"]')).toBeVisible();
  });
});
