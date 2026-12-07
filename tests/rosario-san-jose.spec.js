const { test, expect } = require('@playwright/test');

const PAGE = 'http://127.0.0.1:8321/rosario-san-jose/';

test.describe('Rosario de San José: la página completa', () => {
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
    await expect(page.locator('h1[data-lang="es"]')).toContainText('Rosario de San José');
    const hero = page.locator('img.tup-hero-art[src="/assets/images/rosario-san-jose-hero.svg"]');
    await expect(hero).toBeVisible();
    await expect.poll(() => hero.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('las oraciones y los misterios clave están en español', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('#pray1-es')).toContainText('Señor mío Jesucristo');
    await expect(page.locator('#pray5-es')).toContainText('Dios te salve, José, lleno de la gracia divina');
    await expect(page.locator('#pray5-es')).toContainText('socórrenos a la hora de nuestra muerte');
    await expect(page.locator('#pray6-es')).toContainText('José, hijo de David, no temas acoger a María, tu mujer');
    await expect(page.locator('#pray7-es')).toContainText('os ha nacido un Salvador, el Mesías, el Señor');
    await expect(page.locator('#pray8-es')).toContainText('le pusieron por nombre Jesús');
    await expect(page.locator('#pray9-es')).toContainText('Levántate, toma al niño y a su madre y huye a Egipto');
    await expect(page.locator('#pray10-es')).toContainText('Tu padre y yo te buscábamos angustiados');
    await expect(page.locator('#pray11-es')).toContainText('Acuérdate, oh castísimo esposo de la Virgen María');
    await expect(page.locator('#pray13-es')).toContainText('San José, terror de los demonios');
    await expect(page.locator('body')).toContainText('terror de los demonios');
  });

  test('la nota pastoral está presente y sin promesas automáticas', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('body')).toContainText('intercesión rezada con fe');
    await expect(page.locator('body')).toContainText('no sustituye la confesión');
    await expect(page.locator('body')).toContainText('Inclytum Patriarcham');
  });

  test('la letanía está completa en su desplegable', async ({ page }) => {
    await page.goto(PAGE);
    const det = page.locator('details.ros-litany[data-lang="es"]');
    await expect(det).toHaveCount(1);
    await det.locator('summary').click();
    await expect(page.locator('#pray12-es')).toContainText('Patrono de la Iglesia Universal, ruega por nosotros');
    await expect(page.locator('#pray12-es')).toContainText('Por Jesucristo Nuestro Señor. Amén.');
  });

  test('el menú enlaza la página y el pie se ve', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/rosario-san-jose/"]')).toBeVisible();
    await expect(page.locator('.site-footer')).toContainText('Sin anuncios');
  });

  test('el botón de idioma cambia todo a inglés', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#langToggle').click();
    await expect(page.locator('h1[data-lang="en"]')).toContainText('Rosary of Saint Joseph');
    await expect(page.locator('#pray5-en')).toBeVisible();
    await expect(page.locator('#pray5-en')).toContainText('Hail Joseph, full of divine grace');
    await expect(page.locator('#pray6-en')).toContainText('do not be afraid to take Mary your wife into your home');
    await expect(page.locator('#pray13-en')).toContainText('Saint Joseph, terror of demons');
  });
});
