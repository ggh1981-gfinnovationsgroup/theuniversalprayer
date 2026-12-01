// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('La Pasión de Cristo: del Huerto a la Cruz', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pasion/');
  });

  test('presenta el héroe con el camino de la Pasión', async ({ page }) => {
    await expect(page).toHaveTitle(/La Pasión de Cristo/);
    await expect(page.getByRole('heading', { name: 'La Pasión de Cristo', exact: true })).toBeVisible();
    const hero = page.locator('.pas-hero');
    await expect(hero).toContainText('Del Huerto de los Olivos al sepulcro nuevo');
    await expect(hero.locator('img.tup-hero-art[src="/assets/images/pasion-hero.svg"]')).toBeVisible();
  });

  test('incluye la agonía en el huerto completa con su cita de la Biblia CEE', async ({ page }) => {
    const passage = page.locator('#huerto .pas-passage[data-lang="es"]');
    await expect(passage).toBeVisible();
    await expect(passage).toContainText('Mi alma está triste hasta la muerte');
    await expect(passage).toContainText('Padre mío, si es posible, que pase de mí este cáliz');
    await expect(passage).toContainText('el espíritu está pronto, pero la carne es débil');
    await expect(passage).toContainText('¡Levantaos, vamos! Ya está cerca el que me entrega');
    await expect(passage.locator('cite')).toContainText('Evangelio según san Mateo 26, 36 a 46, Biblia CEE (vatican.va)');
  });

  test('resume los juicios e incluye completo el diálogo ante Pilato según Juan', async ({ page }) => {
    await expect(page.locator('#juicio')).toContainText('Pedro');
    await expect(page.locator('#juicio')).toContainText('Herodes');
    const passage = page.locator('#juicio .pas-passage[data-lang="es"]');
    await expect(passage).toContainText('Mi reino no es de este mundo');
    await expect(passage).toContainText('para dar testimonio de la verdad');
    await expect(passage).toContainText('Y ¿qué es la verdad?');
    await expect(passage).toContainText('A ese no, a Barrabás');
    await expect(passage.locator('cite')).toContainText('Evangelio según san Juan 18, 28 a 40, Biblia CEE (vatican.va)');
  });

  test('incluye el camino del Calvario y la crucifixión según Lucas, completos', async ({ page }) => {
    const passage = page.locator('#calvario .pas-passage[data-lang="es"]');
    await expect(passage).toContainText('Simón de Cirene');
    await expect(passage).toContainText('Hijas de Jerusalén, no lloréis por mí');
    await expect(passage).toContainText('Padre, perdónalos, porque no saben lo que hacen');
    await expect(passage).toContainText('hoy estarás conmigo en el paraíso');
    await expect(passage.locator('cite')).toContainText('Evangelio según san Lucas 23, 26 a 43, Biblia CEE (vatican.va)');
  });

  test('reúne las siete palabras con sus referencias', async ({ page }) => {
    const words = page.locator('#palabras .pas-words[data-lang="es"]');
    await expect(words).toContainText('Primera palabra');
    await expect(words).toContainText('Mujer, ahí tienes a tu hijo');
    await expect(words).toContainText('Dios mío, Dios mío, ¿por qué me has abandonado?');
    await expect(words).toContainText('Tengo sed');
    await expect(words).toContainText('Está cumplido');
    await expect(words).toContainText('Padre, a tus manos encomiendo mi espíritu');
    await expect(words).toContainText('(Lucas 23, 46)');
    await expect(words.locator('cite')).toContainText('Biblia CEE (vatican.va)');
  });

  test('incluye la muerte y la sepultura según Juan, completas', async ({ page }) => {
    const passage = page.locator('#sepultura .pas-passage[data-lang="es"]');
    await expect(passage).toContainText('le traspasó el costado, y al punto salió sangre y agua');
    await expect(passage).toContainText('Mirarán al que traspasaron');
    await expect(passage).toContainText('Nicodemo');
    await expect(passage).toContainText('un sepulcro nuevo donde nadie había sido enterrado todavía');
    await expect(passage.locator('cite')).toContainText('Evangelio según san Juan 19, 28 a 42, Biblia CEE (vatican.va)');
    await expect(page.locator('#sepultura')).toContainText('verdaderamente este era Hijo de Dios');
  });

  test('explica cómo contemplarla hoy y enlaza al Vía Crucis, a Misericordia y a Reconciliación', async ({ page }) => {
    await expect(page.locator('#hoy')).toContainText('Vía Crucis');
    await expect(page.locator('#hoy')).toContainText('ante un crucifijo');
    await expect(page.locator('#hoy .pas-links a[href="/viacrucis/"] span[data-lang="es"]')).toBeVisible();
    await expect(page.locator('.pas-prayer[data-lang="es"]')).toContainText('Señor Jesús, te contemplo en la cruz');
    await expect(page.locator('.pas-links a[href="/misericordia/"] span[data-lang="es"]')).toBeVisible();
    await expect(page.locator('.pas-links a[href="/reconciliacion/"] span[data-lang="es"]')).toBeVisible();
  });

  test('cambia al inglés y muestra los pasajes y las palabras en ese idioma', async ({ page }) => {
    await page.locator('#langToggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'The Passion of Christ', exact: true })).toBeVisible();
    const garden = page.locator('#huerto .pas-passage[data-lang="en"]');
    await expect(garden).toBeVisible();
    await expect(garden).toContainText('My soul is sorrowful even to death');
    await expect(garden).toContainText('let this cup pass from me');
    await expect(garden.locator('cite')).toContainText('Gospel according to Matthew 26:36-46, New American Bible (USCCB)');
    const trial = page.locator('#juicio .pas-passage[data-lang="en"]');
    await expect(trial).toContainText('My kingdom does not belong to this world');
    await expect(trial).toContainText('What is truth?');
    const calvary = page.locator('#calvario .pas-passage[data-lang="en"]');
    await expect(calvary).toContainText('Father, forgive them, they know not what they do');
    await expect(calvary).toContainText('today you will be with me in Paradise');
    const words = page.locator('#palabras .pas-words[data-lang="en"]');
    await expect(words).toContainText('Woman, behold, your son');
    await expect(words).toContainText('My God, my God, why have you forsaken me?');
    await expect(words).toContainText('It is finished');
    await expect(words).toContainText('Father, into your hands I commend my spirit');
    const burial = page.locator('#sepultura .pas-passage[data-lang="en"]');
    await expect(burial).toContainText('immediately blood and water flowed out');
    await expect(burial).toContainText('They will look upon him whom they have pierced');
    await expect(burial.locator('cite')).toContainText('Gospel according to John 19:28-42, New American Bible (USCCB)');
    await expect(page.locator('.pas-prayer[data-lang="en"]')).toContainText('Lord Jesus, I contemplate you on the cross');
    const stored = await page.evaluate(() => localStorage.getItem('tup_lang'));
    expect(stored).toBe('en');
  });

  test('dispara el evento de cambio de idioma con el idioma elegido', async ({ page }) => {
    await page.evaluate(() => {
      window.__pasLangEvents = [];
      window.addEventListener('tup:langchange', event => {
        window.__pasLangEvents.push(event.detail);
      });
    });
    await page.locator('#langToggle').click();
    const events = await page.evaluate(() => window.__pasLangEvents);
    expect(events).toEqual(['en']);
  });

  test('incluye la sección en el menú lateral', async ({ page }) => {
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav a[href="/pasion/"]')).toBeVisible();
  });
});

test.describe('La Pasión de Cristo en pantalla angosta', () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test('no desborda horizontalmente a 320 px', async ({ page }) => {
    await page.goto('/pasion/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
