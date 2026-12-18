const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const PAGE = '/salmo-51/';
const ROOT = path.join(__dirname, '..');

test.describe('Salmo 51: la página completa', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tup_lang', 'es'));
  });

  test('el encabezado es el estándar del sitio', async ({ page }) => {
    const resp = await page.goto(PAGE);
    expect(resp.ok()).toBeTruthy();
    await expect(page.locator('.site-header .logo-text')).toHaveText('The Universal Prayer');
    await expect(page.locator('#langToggle')).toBeVisible();
    await expect(page.locator('#hamburgerBtn')).toBeVisible();
    await expect(page.locator('.site-footer')).toContainText('Sin anuncios');
  });

  test('el héroe se ve y no desborda a 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(PAGE);
    await expect(page.locator('h1[data-lang="es"]')).toContainText('Salmo 51');
    const hero = page.locator('img.tup-hero-art[src="/assets/images/salmo-51-hero.svg"]');
    await expect(hero).toBeVisible();
    await expect.poll(() => hero.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('el Salmo 51 va completo en español (Biblia CEE)', async ({ page }) => {
    await page.goto(PAGE);
    const salmo = page.locator('#ps51-es');
    await expect(salmo).toContainText('Al Director. Salmo de David. Cuando el profeta Natán lo visitó');
    await expect(salmo).toContainText('Misericordia, Dios mío, por tu bondad');
    await expect(salmo).toContainText('por tu inmensa compasión borra mi culpa');
    await expect(salmo).toContainText('crea en mí un corazón puro');
    await expect(salmo).toContainText('un corazón quebrantado y humillado');
    await expect(salmo).toContainText('sobre tu altar se inmolarán novillos');
    await expect(page.locator('body')).toContainText('Salmo 51, 1-21, Biblia CEE (vatican.va)');
  });

  test('el Salmo 51 va completo en inglés (New American Bible)', async ({ page }) => {
    await page.goto(PAGE);
    const psalm = page.locator('#ps51-en');
    await expect(psalm).toContainText('For the leader. A psalm of David, when Nathan the prophet came to him');
    await expect(psalm).toContainText('Have mercy on me, God, in accord with your merciful love');
    await expect(psalm).toContainText('A clean heart create for me, God');
    await expect(psalm).toContainText('a contrite, humbled heart, O God, you will not scorn');
    await expect(psalm).toContainText('then they will offer up young bulls on your altar');
    await expect(page.locator('body')).toContainText('Psalm 51:1-21, New American Bible (bible.usccb.org)');
  });

  test('la explicación nombra el Miserere, a David y a Natán, y enlaza a Reconciliación', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('body')).toContainText('Miserere');
    await expect(page.locator('body')).toContainText('siete salmos penitenciales');
    await expect(page.locator('body')).toContainText('profeta Natán');
    await expect(page.locator('body')).toContainText('Liturgia de las Horas');
    await expect(page.locator('a[href="/reconciliacion/"]').first()).toBeAttached();
  });

  test('la entrada del menú salmo51 existe con icono único en todo menu.js', async ({ page }) => {
    const menu = fs.readFileSync(path.join(ROOT, 'assets/js/menu.js'), 'utf8');
    expect(menu).toContain("id: 'salmo51'");
    expect(menu).toContain("href: '/salmo-51/'");
    expect(menu).toContain("es: 'Salmo 51'");
    expect(menu).toContain("en: 'Psalm 51'");
    const entry = menu.split('\n').find((l) => l.includes("id: 'salmo51'"));
    expect(entry).toContain('💧');
    expect(menu.split('💧').length - 1).toBe(1);

    await page.goto(PAGE);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/salmo-51/"]')).toBeVisible();
    await expect(page.locator('#sideNav a[href="/salmo-51/"]')).toContainText('Salmo 51');
  });

  test('el sitemap contiene la URL de la página', async () => {
    const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('theuniversalprayer.com/salmo-51/');
  });

  test('el botón de idioma cambia todo a inglés', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#langToggle').click();
    await expect(page.locator('h1[data-lang="en"]')).toContainText('Psalm 51');
    await expect(page.locator('#ps51-en')).toBeVisible();
    await expect(page.locator('#ps51-es')).toBeHidden();
    const lang = await page.evaluate(() => localStorage.getItem('tup_lang'));
    expect(lang).toBe('en');
  });
});
