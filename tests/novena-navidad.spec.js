const { test, expect } = require('@playwright/test');

const PAGE = '/novena-navidad/';

test.describe('Novena de Navidad: la página completa', () => {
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
    await expect(page.locator('h1[data-lang="es"]')).toContainText('Novena de Navidad');
    const hero = page.locator('img.tup-hero-art[src="/assets/images/novena-navidad-hero.svg"]');
    await expect(hero).toBeVisible();
    await expect.poll(() => hero.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('la introducción nombra a los Heraldos, al P. Juan Navarro y la intención especial', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('body')).toContainText('Novena de Navidad de los Heraldos del Evangelio');
    await expect(page.locator('body')).toContainText('P. Juan Navarro');
    await expect(page.locator('body')).toContainText('del 16 al 24 de diciembre');
    await expect(page.locator('body')).toContainText('intención especial');
    await expect(page.locator('body')).toContainText('a los pies del Niño Jesús');
  });

  test('Lucas 2, 1 a 7 va completo en español y en inglés', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('#lc2-es')).toContainText('Sucedió en aquellos días que salió un decreto del emperador Augusto');
    await expect(page.locator('#lc2-es')).toContainText('Este primer empadronamiento se hizo siendo Cirino gobernador de Siria');
    await expect(page.locator('#lc2-es')).toContainText('lo recostó en un pesebre, porque no había sitio para ellos en la posada');
    await expect(page.locator('body')).toContainText('Evangelio según san Lucas 2, 1-7, Biblia CEE (vatican.va)');
    await expect(page.locator('#lc2-en')).toContainText('In those days a decree went out from Caesar Augustus');
    await expect(page.locator('#lc2-en')).toContainText('when Quirinius was governor of Syria');
    await expect(page.locator('#lc2-en')).toContainText('because there was no room for them in the inn');
    await expect(page.locator('body')).toContainText('Gospel according to Luke 2:1-7, New American Bible (bible.usccb.org)');
  });

  test('hay nueve tarjetas de día con su fecha', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('.nav-day-card')).toHaveCount(9);
    const fechas = ['16 de diciembre', '17 de diciembre', '18 de diciembre', '19 de diciembre', '20 de diciembre', '21 de diciembre', '22 de diciembre', '23 de diciembre', '24 de diciembre'];
    for (let i = 0; i < fechas.length; i++) {
      await expect(page.locator(`.nav-day-card[data-day="${i + 1}"] .nav-day-date[data-lang="es"]`)).toHaveText(fechas[i]);
    }
  });

  test('los días 1, 2, 3, 4, 5, 6, 7 y 8 llevan su título y su enlace de video', async ({ page }) => {
    await page.goto(PAGE);
    const dia1 = page.locator('.nav-day-card[data-day="1"]');
    await expect(dia1).toContainText('El Niño Jesús llama a la puerta de quien está solo');
    await expect(dia1.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=ffqJE7fJqxk');
    const dia2 = page.locator('.nav-day-card[data-day="2"]');
    await expect(dia2).toContainText('La Sagrada Familia también conoció las dificultades');
    await expect(dia2.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=cshbGy335FM');
    const dia3 = page.locator('.nav-day-card[data-day="3"]');
    await expect(dia3).toContainText('En el dolor, el Niño Jesús no nos deja solos');
    await expect(dia3.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=-we8Hln6dPk');
    const dia4 = page.locator('.nav-day-card[data-day="4"]');
    await expect(dia4).toContainText('La misericordia de Dios es infinitamente mayor');
    await expect(dia4.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=5HG3fXSv9M4');
    const dia5 = page.locator('.nav-day-card[data-day="5"]');
    await expect(dia5).toContainText('Para Dios nunca es tarde');
    await expect(dia5.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=yB5BNfIpL4E');
    const dia6 = page.locator('.nav-day-card[data-day="6"]');
    await expect(dia6).toContainText('En brazos del Padre, como un niño');
    await expect(dia6.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=8m4jxQJYeRI');
    const dia7 = page.locator('.nav-day-card[data-day="7"]');
    await expect(dia7).toContainText('Un nuevo Nazaret en su hogar');
    await expect(dia7.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=9ufdaz5V2fk');
    const dia8 = page.locator('.nav-day-card[data-day="8"]');
    await expect(dia8).toContainText('Cada niño es una semilla del cielo');
    await expect(dia8.locator('a.nav-btn[data-lang="es"]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=5nt6Uh8rqTM');
  });

  test('el día 9 anuncia su estreno a medianoche y no lleva enlace inventado', async ({ page }) => {
    await page.goto(PAGE);
    for (let d = 9; d <= 9; d++) {
      const card = page.locator(`.nav-day-card[data-day="${d}"]`);
      await expect(card.locator('.nav-soon[data-lang="es"]')).toContainText('se estrena a medianoche');
      await expect(card.locator('a.nav-btn')).toHaveCount(0);
    }
  });

  test('el menú enlaza la página y el pie se ve', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/novena-navidad/"]')).toBeVisible();
    await expect(page.locator('#sideNav a[href="/novena-navidad/"]')).toContainText('Novena de Navidad');
    await expect(page.locator('.site-footer')).toContainText('Sin anuncios');
  });

  test('el botón de idioma cambia todo a inglés', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#langToggle').click();
    await expect(page.locator('h1[data-lang="en"]')).toContainText('Christmas Novena');
    await expect(page.locator('#lc2-en')).toBeVisible();
    await expect(page.locator('.nav-day-card[data-day="2"]')).toContainText('The Holy Family also knew hardship');
    await expect(page.locator('.nav-day-card[data-day="3"]')).toContainText('In suffering, the Child Jesus does not leave us alone');
    await expect(page.locator('.nav-day-card[data-day="4"]')).toContainText("God's mercy is infinitely greater");
    await expect(page.locator('.nav-day-card[data-day="5"]')).toContainText('For God it is never too late');
    await expect(page.locator('.nav-day-card[data-day="6"]')).toContainText('In the arms of the Father, like a child');
    await expect(page.locator('.nav-day-card[data-day="7"]')).toContainText('A new Nazareth in your home');
    await expect(page.locator('.nav-day-card[data-day="8"]')).toContainText('Every child is a seed of heaven');
    await expect(page.locator('.nav-day-card[data-day="9"] .nav-soon[data-lang="en"]')).toContainText('premieres at midnight');
    const lang = await page.evaluate(() => localStorage.getItem('tup_lang'));
    expect(lang).toBe('en');
  });
});
