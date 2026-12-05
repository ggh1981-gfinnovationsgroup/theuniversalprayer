// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Medalla de San Benito: interpretación pastoral de las siglas', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/medalla-san-benito/');
  });

  test('la tarjeta de interpretación pastoral está presente con las ocho siglas', async ({ page }) => {
    const card = page.locator('.med-card', { hasText: 'interpretación pastoral' });
    await expect(card.locator('h2[data-lang="es"]')).toHaveText('Lo que cada sigla nos enseña: interpretación pastoral');
    const entries = card.locator('.med-siglas[data-lang="es"] .med-sigla');
    await expect(entries).toHaveCount(8);
    await expect(card).toContainText('No peleamos solos');
    await expect(card).toContainText('Todo termina en paz');
  });

  test('incluye los textos completos de Juan 8, 12 y Juan 14, 27 con su cita CEE', async ({ page }) => {
    const card = page.locator('.med-card', { hasText: 'interpretación pastoral' });
    await expect(card).toContainText('Yo soy la luz del mundo; el que me sigue no camina en tinieblas, sino que tendrá la luz de la vida');
    await expect(card).toContainText('Evangelio según san Juan 8, 12, Biblia CEE (vatican.va)');
    await expect(card).toContainText('La paz os dejo, mi paz os doy; no os la doy yo como la da el mundo. Que no se turbe vuestro corazón ni se acobarde');
    await expect(card).toContainText('Evangelio según san Juan 14, 27, Biblia CEE (vatican.va)');
  });

  test('cierra con la enseñanza de la Iglesia sobre los sacramentales', async ({ page }) => {
    const card = page.locator('.med-card', { hasText: 'interpretación pastoral' });
    await expect(card).toContainText('Catecismo de la Iglesia Católica, números 1667 a 1670');
    await expect(card).toContainText('la medalla no obra por magia');
  });

  test('la versión en inglés muestra la interpretación con sus citas NAB', async ({ page }) => {
    await page.locator('#langToggle').click();
    const card = page.locator('.med-card', { hasText: 'a pastoral reading' });
    await expect(card).toContainText('We do not fight alone');
    await expect(card).toContainText('I am the light of the world. Whoever follows me will not walk in darkness, but will have the light of life');
    await expect(card).toContainText('Peace I leave with you; my peace I give to you');
  });

  test('sin desborde horizontal a 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/medalla-san-benito/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
