// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('El Magníficat: el cántico de María', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/magnificat/');
  });

  test('presenta el héroe con el cántico de María', async ({ page }) => {
    await expect(page).toHaveTitle(/El Magníficat/);
    await expect(page.getByRole('heading', { name: 'El Magníficat', exact: true })).toBeVisible();
    const hero = page.locator('.mag-hero');
    await expect(hero).toContainText('Lucas 1, 46 a 55');
    await expect(hero.locator('img.tup-hero-art[src="/assets/images/magnificat-hero.svg"]')).toBeVisible();
  });

  test('incluye el cántico completo en español con su cita de la Biblia CEE', async ({ page }) => {
    const canticle = page.locator('.mag-canticle[data-lang="es"]');
    await expect(canticle).toBeVisible();
    await expect(canticle).toContainText('Proclama mi alma la grandeza del Señor');
    await expect(canticle).toContainText('porque ha mirado la humildad de su esclava');
    await expect(canticle).toContainText('y su misericordia llega a sus fieles de generación en generación');
    await expect(canticle).toContainText('derriba del trono a los poderosos');
    await expect(canticle).toContainText('en favor de Abrahán y su descendencia por siempre');
    await expect(canticle.locator('cite')).toContainText('Evangelio según san Lucas 1, 46 a 55, Biblia CEE (vatican.va)');
  });

  test('incluye La Magnífica, la forma popular en que se reza el cántico', async ({ page }) => {
    const tradicional = page.locator('#magnifica-tradicional-es');
    await expect(tradicional).toBeVisible();
    await expect(tradicional).toContainText('Glorifica mi alma al Señor');
    await expect(tradicional).toContainText('me tendrá por dichosa y feliz');
    await expect(tradicional).toContainText('cosas grandes y maravillosas');
    await expect(tradicional).toContainText('a los ricos dejó sin cosa alguna');
    await expect(tradicional).toContainText('por los siglos de los siglos');
    await expect(tradicional.locator('cite')).toContainText('Desde la Fe');
    await expect(page.locator('#cantico')).toContainText('tal como la reza el pueblo');
  });

  test('muestra La Magnífica en inglés al cambiar el idioma', async ({ page }) => {
    await page.locator('#langToggle').click();
    const tradicional = page.locator('#magnifica-tradicional-en');
    await expect(tradicional).toBeVisible();
    await expect(tradicional).toContainText('My soul glorifies the Lord');
    await expect(tradicional).toContainText('great and marvelous things in my favor');
    await expect(tradicional).toContainText('left the rich with nothing at all');
    await expect(page.locator('#magnifica-tradicional-es')).toBeHidden();
  });

  test('explica la Visitación, los temas y las Vísperas, y enlaza a María', async ({ page }) => {
    await expect(page.locator('#que-es')).toContainText('Visitación');
    await expect(page.locator('#que-es')).toContainText('cántico de Ana');
    await expect(page.locator('#temas')).toContainText('Dios mira a los humildes');
    await expect(page.locator('#temas')).toContainText('Su misericordia llega de generación en generación');
    await expect(page.locator('#temas')).toContainText('Abrahán');
    await expect(page.locator('#hoy')).toContainText('Vísperas');
    await expect(page.locator('#hoy')).toContainText('Liturgia de las Horas');
    await expect(page.locator('.mag-prayer[data-lang="es"]')).toContainText('Señor, mi alma proclama tu grandeza');
    await expect(page.locator('.mag-links a[href="/maria/"] span[data-lang="es"]')).toBeVisible();
  });

  test('incluye los textos completos de la Visitación y del cántico de Ana', async ({ page }) => {
    const refs = page.locator('details.tup-ref[data-lang="es"]');
    await expect(refs).toHaveCount(2);
    await refs.nth(0).locator('summary').click();
    await expect(refs.nth(0).locator('.tup-ref-verse')).toContainText('Bienaventurada la que ha creído');
    await expect(refs.nth(0).locator('cite')).toContainText('Biblia CEE (vatican.va)');
    await refs.nth(1).locator('summary').click();
    await expect(refs.nth(1).locator('.tup-ref-verse')).toContainText('Mi corazón se regocija en el Señor');
    await expect(refs.nth(1).locator('.tup-ref-verse')).toContainText('Él levanta del polvo al desvalido');
  });

  test('cambia al inglés y muestra el cántico en ese idioma', async ({ page }) => {
    await page.locator('#langToggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'The Magnificat', exact: true })).toBeVisible();
    const canticle = page.locator('.mag-canticle[data-lang="en"]');
    await expect(canticle).toBeVisible();
    await expect(canticle).toContainText('My soul proclaims the greatness of the Lord');
    await expect(canticle).toContainText('he has looked upon his handmaid’s lowliness');
    await expect(canticle).toContainText('His mercy is from age to age');
    await expect(canticle).toContainText('He has thrown down the rulers from their thrones');
    await expect(canticle).toContainText('to Abraham and to his descendants forever');
    await expect(canticle.locator('cite')).toContainText('Gospel according to Luke 1:46-55, New American Bible (USCCB)');
    await expect(page.locator('#hoy')).toContainText('Vespers');
    await expect(page.locator('.mag-prayer[data-lang="en"]')).toContainText('Lord, my soul proclaims your greatness');
    const stored = await page.evaluate(() => localStorage.getItem('tup_lang'));
    expect(stored).toBe('en');
  });

  test('dispara el evento de cambio de idioma con el idioma elegido', async ({ page }) => {
    await page.evaluate(() => {
      window.__magLangEvents = [];
      window.addEventListener('tup:langchange', event => {
        window.__magLangEvents.push(event.detail);
      });
    });
    await page.locator('#langToggle').click();
    const events = await page.evaluate(() => window.__magLangEvents);
    expect(events).toEqual(['en']);
  });

  test('incluye la sección en el menú lateral', async ({ page }) => {
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/magnificat/"]')).toBeVisible();
  });
});

test.describe('El Magníficat en pantalla angosta', () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test('no desborda horizontalmente a 320 px', async ({ page }) => {
    await page.goto('/magnificat/');
    for (const ref of await page.locator('details.tup-ref[data-lang="es"] summary').all()) {
      await ref.click();
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
