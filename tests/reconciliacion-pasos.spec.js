const { test, expect } = require('@playwright/test');

const PAGE = '/reconciliacion/';

test.describe('Reconciliación: cómo hacerla, paso a paso', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tup_lang', 'es'));
    await page.goto(PAGE);
  });

  test('la sección nueva existe con su título en ambos idiomas', async ({ page }) => {
    const section = page.locator('#como-reconciliarse');
    await expect(section).toBeAttached();
    await expect(section.locator('h2[data-lang="es"]')).toHaveText('Cómo hacer la reconciliación, paso a paso');
    await expect(section.locator('h2[data-lang="en"]')).toHaveText('How to make your reconciliation, step by step');
  });

  test('la sección va después de la preparación y antes de después de confesarte', async ({ page }) => {
    const heads = await page.locator('main h2[data-lang="es"]').allTextContents();
    const prep = heads.findIndex((t) => t.includes('Preparación para la Reconciliación'));
    const nueva = heads.findIndex((t) => t.includes('Cómo hacer la reconciliación, paso a paso'));
    const despues = heads.findIndex((t) => t.includes('Después de confesarte'));
    expect(prep).toBeGreaterThanOrEqual(0);
    expect(nueva).toBeGreaterThan(prep);
    expect(despues).toBeGreaterThan(nueva);
  });

  test('trae los 8 pasos en español y en inglés', async ({ page }) => {
    const section = page.locator('#como-reconciliarse');
    await expect(section.locator('.rec-step h3[data-lang="es"]')).toHaveCount(8);
    await expect(section.locator('.rec-step h3[data-lang="en"]')).toHaveCount(8);
    const pasosEs = [
      '1) Al llegar',
      '2) Inicio y saludo',
      '3) Tu última confesión y tu estado de vida',
      '4) Confiesa tus pecados',
      '5) Escucha al sacerdote',
      '6) Acto de contrición',
      '7) La absolución',
      '8) Al salir',
    ];
    for (const titulo of pasosEs) {
      await expect(section).toContainText(titulo);
    }
    const stepsEn = [
      '1) When you arrive',
      '2) Beginning and greeting',
      '3) Your last confession and your state of life',
      '4) Confess your sins',
      '5) Listen to the priest',
      '6) Act of contrition',
      '7) The absolution',
      '8) When you leave',
    ];
    for (const titulo of stepsEn) {
      await expect(section).toContainText(titulo);
    }
    await expect(section).toContainText('Ave María Purísima');
    await expect(section).toContainText('Sin pecado concebida');
    await expect(section).toContainText('Yo te absuelvo de tus pecados en el nombre del Padre, y del Hijo, y del Espíritu Santo');
    await expect(section).toContainText('I absolve you from your sins in the name of the Father, and of the Son, and of the Holy Spirit');
  });

  test('el acto de contrición va completo en español', async ({ page }) => {
    const section = page.locator('#como-reconciliarse');
    await expect(section).toContainText('Señor mío Jesucristo, Dios y hombre verdadero, Creador, Padre y Redentor mío');
    await expect(section).toContainText('me pesa de todo corazón haberos ofendido');
    await expect(section).toContainText('propongo firmemente nunca más pecar, confesarme y cumplir la penitencia que me fuere impuesta. Amén.');
  });

  test('el acto de contrición se ve abierto, sin tocar ningún desplegable', async ({ page }) => {
    const section = page.locator('#como-reconciliarse');
    const acto = section.locator('.rec-verse-static[data-lang="es"] blockquote');
    await expect(acto).toBeVisible();
    await expect(section.locator('details summary', { hasText: 'acto de contrición tradicional' })).toHaveCount(0);
  });

  test('el acto de contrición va completo en inglés', async ({ page }) => {
    const section = page.locator('#como-reconciliarse');
    await expect(section).toContainText('O my God, I am heartily sorry for having offended Thee');
    await expect(section).toContainText('who art all good and deserving of all my love');
    await expect(section).toContainText('to sin no more and to avoid the near occasions of sin. Amen.');
  });
});
