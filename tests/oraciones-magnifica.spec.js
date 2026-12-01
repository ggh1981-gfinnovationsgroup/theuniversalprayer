// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Oraciones básicas: La Magnífica en su versión mexicana', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/oraciones/');
    await page.locator('#or-magnificat .or-prayer-header').click();
  });

  test('la tarjeta se titula La Magnífica y trae la versión mexicana completa', async ({ page }) => {
    const card = page.locator('#or-magnificat');
    await expect(card.locator('.or-prayer-name[data-lang="es"]')).toContainText('La Magnífica');
    const text = card.locator('.or-prayer-text[data-lang="es"]');
    await expect(text).toBeVisible();
    await expect(text).toContainText('Glorifica mi alma al Señor');
    await expect(text).toContainText('me tendrá por dichosa y feliz');
    await expect(text).toContainText('cosas grandes y maravillosas');
    await expect(text).toContainText('a los ricos dejó sin cosa alguna');
    await expect(text).toContainText('por los siglos de los siglos');
    await expect(text).not.toContainText('Proclama mi alma la grandeza');
    await expect(text).not.toContainText('humillación de su esclava');
  });

  test('la nota explica la forma mexicana y enlaza a la sección del Magníficat', async ({ page }) => {
    const note = page.locator('#or-magnificat .or-prayer-note[data-lang="es"]');
    await expect(note).toContainText('en México se reza de memoria');
    await expect(note).toContainText('Desde la Fe');
    await expect(note.locator('a[href="/magnificat/"]')).toBeVisible();
  });

  test('al cambiar a inglés muestra la versión en ese idioma de La Magnífica', async ({ page }) => {
    await page.locator('#langToggle').click();
    const text = page.locator('#or-magnificat .or-prayer-text[data-lang="en"]');
    await expect(text).toBeVisible();
    await expect(text).toContainText('My soul glorifies the Lord');
    await expect(text).toContainText('great and marvelous things in my favor');
    await expect(text).toContainText('left the rich with nothing at all');
    await expect(page.locator('#or-magnificat .or-prayer-text[data-lang="es"]')).toBeHidden();
  });
});

test.describe('Oraciones básicas en pantalla angosta', () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test('no desborda horizontalmente a 320 px con La Magnífica abierta', async ({ page }) => {
    await page.goto('/oraciones/');
    await page.locator('#or-magnificat .or-prayer-header').click();
    await expect(page.locator('#or-magnificat .or-prayer-text[data-lang="es"]')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
