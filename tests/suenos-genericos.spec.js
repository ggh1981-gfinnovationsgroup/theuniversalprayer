// @ts-check
const { test, expect } = require('@playwright/test');

// Agregados genéricos sobre los sueños en páginas existentes:
// Emergencias (tarjeta al despertar), Rosario (150 Padrenuestros),
// Reconciliación (sueño que inquieta la conciencia) y Desierto (prudencia).

test.describe('Emergencias: tarjeta al despertar de un mal sueño', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/emergencias/');
  });

  test('la tarjeta existe junto a las situaciones y trae su oración', async ({ page }) => {
    const card = page.locator('#sec-despertar');
    await expect(card).toHaveCount(1);
    await expect(card.locator('.emerg-summary-title[data-lang="es"]')).toHaveText('Al despertar de un mal sueño');
    await expect(card.locator('#pray-despertar-es')).toContainText('Jesús, en ti confío');
    await expect(card.locator('#pray-despertar-en')).toContainText('Jesus, I trust in you');
  });

  test('incluye el Salmo 4 completo en español e inglés con su cita', async ({ page }) => {
    const card = page.locator('#sec-despertar');
    const es = card.locator('details.tup-ref[data-lang="es"]');
    await expect(es).toHaveCount(1);
    await expect(es).toContainText('Escúchame cuando te invoco, Dios de mi justicia');
    await expect(es).toContainText('En paz me acuesto y enseguida me duermo');
    await expect(es.locator('cite')).toContainText('Salmo 4, Biblia CEE (vatican.va)');
    const en = card.locator('details.tup-ref[data-lang="en"]');
    await expect(en).toHaveCount(1);
    await expect(en).toContainText('Answer me when I call, my saving God');
    await expect(en).toContainText('In peace I will lie down and fall asleep');
    await expect(en.locator('cite')).toContainText('Psalm 4, New American Bible (USCCB)');
  });

  test('enlaza al Salmo 91 en Salmos diarios sin duplicarlo', async ({ page }) => {
    const card = page.locator('#sec-despertar');
    await expect(card.locator('a[href="/salmos-diarios/"][data-lang="es"]')).toHaveCount(1);
    await expect(card).not.toContainText('El que habita al amparo del Altísimo');
  });

  test('cambia al inglés con el toggle de idioma', async ({ page }) => {
    await page.locator('#langToggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const card = page.locator('#sec-despertar');
    await expect(card.locator('.emerg-summary-title[data-lang="en"]')).toBeVisible();
    await card.locator('summary.emerg-summary').click();
    await expect(card.locator('#pray-despertar-en')).toBeVisible();
  });
});

test.describe('Rosario: el salterio de los sencillos', () => {
  test('la historia menciona los 150 Padrenuestros en español e inglés', async ({ page }) => {
    await page.goto('/rosario/');
    const body = page.locator('#rosaryHisBody');
    await expect(body).toContainText('150 Padrenuestros');
    await expect(body).toContainText('salterio de los sencillos');
    await page.evaluate(() => localStorage.setItem('tup_lang', 'en'));
    await page.reload();
    await expect(body).toContainText('150 Our Fathers');
    await expect(body).toContainText('psalter of the simple');
  });
});

test.describe('Reconciliación: el sueño que inquieta la conciencia', () => {
  test('el bloque breve está antes de la preparación y enlaza a Desierto', async ({ page }) => {
    await page.goto('/reconciliacion/');
    const block = page.locator('.rec-highlight', { hasText: '¿Un sueño te dejó la conciencia inquieta?' });
    await expect(block).toHaveCount(1);
    await expect(block).toContainText('júzgalo por sus frutos');
    await expect(block.locator('a[href="/desierto/"]')).toHaveCount(1);
    const en = page.locator('.rec-highlight', { hasText: 'Did a dream leave your conscience unsettled?' });
    await expect(en).toHaveCount(1);
    await expect(en).toContainText('judge it by its fruits');
  });
});

test.describe('Desierto: prudencia ante los sueños', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/desierto/');
  });

  test('aplica el discernimiento a los sueños con la cautela del Catecismo', async ({ page }) => {
    const es = page.locator('.des-legacy-protocol[data-lang="es"]', { hasText: 'vale también para los sueños' });
    await expect(es).toHaveCount(1);
    await expect(es).toContainText('Catecismo, 2115 a 2117');
    await expect(es).toContainText('hablarlo con un sacerdote');
    const en = page.locator('.des-legacy-protocol[data-lang="en"]', { hasText: 'holds for dreams as well' });
    await expect(en).toHaveCount(1);
    await expect(en).toContainText('Catechism, 2115 to 2117');
  });

  test('incluye Eclesiástico 34, 1 a 8 completo en ambos idiomas', async ({ page }) => {
    const es = page.locator('details.tup-ref[data-lang="es"]', { hasText: 'Eclesiástico 34' });
    await expect(es).toHaveCount(1);
    await expect(es).toContainText('Las esperanzas vanas y engañosas son propias del necio');
    await expect(es).toContainText('la sabiduría en una boca sincera es perfección');
    await expect(es.locator('cite')).toContainText('Eclesiástico 34, 1 a 8, Biblia CEE (vatican.va)');
    const en = page.locator('details.tup-ref[data-lang="en"]', { hasText: 'Sirach 34' });
    await expect(en).toHaveCount(1);
    await expect(en).toContainText('Empty and false are the hopes of the senseless');
    await expect(en).toContainText('in the mouth of the faithful is complete wisdom');
    await expect(en.locator('cite')).toContainText('Sirach 34:1-8, New American Bible (USCCB)');
  });
});

test.describe('sin desborde horizontal a 320 px en las páginas tocadas', () => {
  test.use({ viewport: { width: 320, height: 720 } });
  for (const path of ['/emergencias/', '/rosario/', '/desierto/']) {
    test(`${path} no desborda a 320 px`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => {
        // El menú lateral global es fijo y vive fuera de pantalla; no es contenido de la página.
        document.querySelectorAll('.side-nav, .side-nav-overlay').forEach(el => el.remove());
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  // Reconciliación ya desborda a 320 px por su rejilla principal, un defecto previo
  // ajeno a este agregado; aquí se verifica solo que el bloque nuevo sí cabe.
  test('/reconciliacion/ el bloque nuevo no desborda a 320 px', async ({ page }) => {
    await page.goto('/reconciliacion/');
    const box = await page.locator('.rec-highlight', { hasText: '¿Un sueño te dejó la conciencia inquieta?' }).boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  });
});
