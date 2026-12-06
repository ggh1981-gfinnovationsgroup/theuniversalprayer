const { test, expect } = require('@playwright/test');

const PAGE = 'http://127.0.0.1:8321/mil-avemarias/';

test.describe('Las Mil Avemarías: la devoción completa', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tup_lang', 'es'));
  });

  test('el encabezado es el estándar del sitio', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('.site-header .logo-text')).toHaveText('The Universal Prayer');
    await expect(page.locator('#langToggle')).toBeVisible();
    await expect(page.locator('#hamburgerBtn')).toBeVisible();
  });

  test('el héroe y las secciones principales se ven en español', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('h1')).toContainText('Las Mil Avemarías');
    const hero = page.locator('.tup-hero-art');
    await expect(hero).toBeVisible();
    expect(await hero.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('#historia')).toContainText('Catalina de Bolonia');
    await expect(page.locator('#historia')).toContainText('1445');
    await expect(page.locator('#como')).toContainText('29 de noviembre');
    await expect(page.locator('#como')).toContainText('23 de diciembre');
  });

  test('el rezo trae las cuatro decenas con sus bendiciones y el Avemaría entero', async ({ page }) => {
    await page.goto(PAGE);
    const rezo = page.locator('#rezo');
    await expect(rezo).toContainText('Dios te salve, María, llena eres de gracia');
    await expect(rezo).toContainText('Bendita sea, oh María, la hora en que fuiste elegida como Madre de Dios');
    await expect(rezo).toContainText('Bendita sea, oh María, la hora en que te convertiste en Madre del Hijo de Dios');
    await expect(rezo).toContainText('el primer latido materno que sentiste por el Hijo de Dios');
    await expect(rezo).toContainText('el primer beso que diste a tu Hijo e Hijo de Dios');
    await expect(rezo).toContainText('Alabado sea Dios por siempre');
    await expect(rezo.locator('.mil-blessing[data-lang="es"]')).toHaveCount(4);
  });

  test('la forma de Santa Faustina está presente con su referencia al Diario', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('#faustina')).toContainText('Faustina Kowalska');
    await expect(page.locator('#faustina')).toContainText('Inmaculada');
    await expect(page.locator('body')).toContainText('1412 y 1413');
  });

  test('el menú enlaza la sección y el pie se ve', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/mil-avemarias/"]')).toBeVisible();
    await expect(page.locator('.site-footer')).toContainText('Sin anuncios');
  });

  test('el botón de idioma cambia todo a inglés', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#langToggle').click();
    await expect(page.locator('h1')).toContainText('The Thousand Hail Marys');
    await expect(page.locator('#rezo')).toContainText('Hail Mary, full of grace');
    await expect(page.locator('#rezo')).toContainText('the hour in which you were chosen as Mother of God');
    await expect(page.locator('#faustina')).toContainText('Faustina Kowalska');
    await expect(page.locator('#oracion-mil-avemarias-en')).toBeVisible();
  });

  test('sin desborde horizontal a 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(PAGE);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
