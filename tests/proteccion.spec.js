const { test, expect } = require('@playwright/test');

const PAGE = 'http://127.0.0.1:8321/oraciones-proteccion/';

test.describe('Oraciones de Protección: la sección completa', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tup_lang', 'es'));
  });

  test('el encabezado es el estándar del sitio', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('.site-header .logo-text')).toHaveText('The Universal Prayer');
    await expect(page.locator('#langToggle')).toBeVisible();
    await expect(page.locator('#hamburgerBtn')).toBeVisible();
  });

  test('el héroe se ve y no desborda a 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(PAGE);
    await expect(page.locator('h1[data-lang="es"]')).toContainText('Oraciones de Protección');
    const hero = page.locator('img.tup-hero-art[src="/assets/images/oraciones-proteccion-hero.svg"]');
    await expect(hero).toBeVisible();
    await expect.poll(() => hero.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('las oraciones clave están en español', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('#pray1-es')).toContainText('defiéndenos en la batalla');
    await expect(page.locator('#pray1-es')).toContainText('arroja al infierno con el divino poder');
    await expect(page.locator('#pray2-es')).toContainText('Vade retro, Satana');
    await expect(page.locator('#pray3-es')).toContainText('Que ninguna influencia del mal tenga poder aquí');
    await expect(page.locator('#pray4-es')).toContainText('El que habita al abrigo del Altísimo');
    await expect(page.locator('#pray5-es')).toContainText('El Señor es mi pastor, nada me falta');
    await expect(page.locator('#pray6-es')).toContainText('Bajo tu amparo nos acogemos, santa Madre de Dios');
    await expect(page.locator('#pray7-es')).toContainText('Ángel de mi guarda');
    await expect(page.locator('#pray8-es')).toContainText('Sangre de Cristo, victoria sobre el maligno, sálvanos');
    await expect(page.locator('#pray9-es')).toContainText('Del maligno enemigo, defiéndeme');
    await expect(page.locator('#pray10-es')).toContainText('Cristo conmigo, Cristo delante de mí, Cristo detrás de mí');
    await expect(page.locator('#pray11-es')).toContainText('San José, terror de los demonios');
  });

  test('la nota pastoral y el Catecismo 1673 están presentes', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('body')).toContainText('Nunca pagues por limpias');
    const ref = page.locator('details.tup-ref[data-lang="es"]', { hasText: 'Catecismo, n. 1673' });
    await expect(ref).toHaveCount(1);
    await ref.locator('summary').click();
    await expect(ref).toContainText('se habla de exorcismo');
    await expect(ref).toContainText('sólo puede ser practicado por un sacerdote');
  });

  test('el menú enlaza la sección y el pie se ve', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/oraciones-proteccion/"]')).toBeVisible();
    await expect(page.locator('.site-footer')).toContainText('Sin anuncios');
  });

  test('el botón de idioma cambia todo a inglés', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#langToggle').click();
    await expect(page.locator('h1[data-lang="en"]')).toContainText('Prayers of Protection');
    await expect(page.locator('#pray1-en')).toBeVisible();
    await expect(page.locator('#pray1-en')).toContainText('defend us in battle');
    await expect(page.locator('#pray2-en')).toContainText('Vade retro, Satana');
    await expect(page.locator('#pray4-en')).toContainText('Whoever dwells in the shelter of the Most High');
    await expect(page.locator('#pray9-en')).toContainText('From the malignant enemy, defend me');
    await expect(page.locator('#pray10-en')).toContainText('Christ with me, Christ before me, Christ behind me');
    await expect(page.locator('#pray11-en')).toContainText('Saint Joseph, terror of demons');
  });
});
