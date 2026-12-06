const { test, expect } = require('@playwright/test');

const PAGE = 'http://127.0.0.1:8321/insiste-y-liberate/';

test.describe('Insiste y libérate: el relato de Daniel 10', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tup_lang', 'es'));
  });

  test('el bloque de Daniel se ve en español con el texto completo', async ({ page }) => {
    await page.goto(PAGE);
    const bloque = page.locator('details.insiste-verse[data-lang="es"]', { hasText: 'Daniel y los veintiún días' });
    await expect(bloque).toHaveCount(1);
    await bloque.locator('summary').click();
    await expect(bloque).toContainText('estaba cumpliendo un luto de tres semanas');
    await expect(bloque).toContainText('Desde el primer día que te dedicaste a intentar comprender');
    await expect(bloque).toContainText('El príncipe del reino de Persia me opuso resistencia durante veintiún días');
    await expect(bloque).toContainText('Miguel, uno de los príncipes supremos, vino en mi auxilio');
    await expect(bloque).toContainText('Nadie me ayuda contra aquellos si no es vuestro príncipe, Miguel');
    await expect(bloque).toContainText('Biblia CEE (vatican.va)');
  });

  test('la lección pastoral de Daniel está presente', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('body')).toContainText('si la respuesta tarda, no concluyas que Dios no te oyó');
    await expect(page.locator('body')).toContainText('puede ser una batalla, no un silencio');
  });

  test('en inglés se ve la versión de Daniel con su cita', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('#langToggle').click();
    const bloque = page.locator('details.insiste-verse[data-lang="en"]', { hasText: 'Daniel and the twenty-one days' });
    await expect(bloque).toHaveCount(1);
    await bloque.locator('summary').click();
    await expect(bloque).toContainText('from the first day you made up your mind to acquire understanding');
    await expect(bloque).toContainText('until finally Michael, one of the chief princes, came to help me');
    await expect(bloque).toContainText('No one supports me against these except Michael, your prince');
    await expect(bloque).toContainText('New American Bible (bible.usccb.org)');
  });

  test('sin desborde horizontal a 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(PAGE);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
