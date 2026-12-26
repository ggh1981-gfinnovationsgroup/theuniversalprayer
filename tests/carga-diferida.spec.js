// Carga diferida: los scripts de fin de body llevan defer donde es seguro
// (la página pinta primero y los scripts ejecutan tras el parseo, en orden),
// las imágenes bajo el primer pantallazo llevan loading lazy y el héroe no,
// y las páginas con dependencias de parseo delicadas quedan sin tocar.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function scriptTags(html) {
  return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].map(m => ({
    src: m[1],
    base: m[1].split('/').pop(),
    defer: /\bdefer\b/.test(m[0]),
  }));
}

// Páginas modificadas: archivo -> scripts que deben llevar defer.
const DEFER_PLAN = {
  'index.html': ['menu.js', 'main.js', 'private-access.js', 'private-search-data.js', 'private-search.js'],
  'historias/index.html': ['menu.js', 'main.js'],
  'intercesor/index.html': ['menu.js', 'main.js'],
  'ninos/index.html': ['tts-wake-lock.js', 'ninos.js', 'menu.js'],
  'adoracion/33dias/index.html': ['native-share.js', 'adoracion-share.js', 'menu.js'],
  'adoracion/hora-santa/index.html': ['menu.js'],
  'adoracion/index.html': ['native-share.js', 'menu.js', 'tts-wake-lock.js'],
  'emergencias/index.html': ['menu.js', 'tts-wake-lock.js', 'native-share.js'],
  'magnificat/index.html': ['menu.js', 'native-share.js'],
  'maria/index.html': ['menu.js', 'native-share.js'],
  'mil-avemarias/index.html': ['menu.js', 'native-share.js'],
  'novena-sagrado-corazon/index.html': ['menu.js', 'native-share.js'],
  'pasion/index.html': ['menu.js', 'native-share.js'],
  'vuelvo-al-padre/index.html': ['menu.js', 'tts-wake-lock.js', 'native-share.js'],
};
for (const d of ['cuaresma-san-miguel', 'diablo', 'difuntos', 'diospadre', 'dopamina',
  'enemigos', 'espiritu', 'ezequiel-16', 'gloria-suprema', 'insiste-y-liberate',
  'jovenes/33dias', 'jovenes', 'juegos', 'matrimonio', 'meses', 'misericordia',
  'musica', 'nomascastigo', 'novena-navidad', 'oraciones', 'quien-soy',
  'reconciliacion', 'renacer-en-cristo', 'rosario', 'sabiduria', 'salud', 'salmo-51']) {
  DEFER_PLAN[`${d}/index.html`] = ['menu.js'];
}
for (const d of ['bella-virtud', 'control-y-confianza', 'desierto', 'medalla-milagrosa',
  'medalla-san-benito', 'oraciones-proteccion', 'rosario-san-jose', 'salmos-diarios',
  'tentaciones', 'viacrucis']) {
  DEFER_PLAN[`${d}/index.html`] = ['menu.js', 'tts-wake-lock.js'];
}

// Scripts que deben quedar clásicos: el inline de la página usa su global
// en tiempo de parseo (initialLanguage / attach de jornadas).
const CLASSIC_PLAN = {
  'emergencias/index.html': ['prayer-share.js'],
  'magnificat/index.html': ['prayer-share.js'],
  'maria/index.html': ['prayer-share.js'],
  'mil-avemarias/index.html': ['prayer-share.js'],
  'novena-sagrado-corazon/index.html': ['prayer-share.js'],
  'pasion/index.html': ['prayer-share.js'],
  'vuelvo-al-padre/index.html': ['prayer-share.js'],
  'adoracion/index.html': ['adoracion-share.js'],
};

// Páginas sin tocar: privado (el inline desbloquea con tupPrivateAccess en
// tiempo de parseo) y juegos (los scripts son el propio juego).
const UNTOUCHED = [
  'privado/barbara/index.html', 'privado/brandon/index.html',
  'privado/clarissa/index.html', 'privado/fabiola/index.html',
  'privado/ian/index.html', 'privado/katherine/index.html',
  'privado/suenos/index.html',
  'juego/index.html', 'juegos/divino-nino/index.html',
  'juegos/espiritu-santo/index.html', 'juegos/felipe-neri/index.html',
  'juegos/inmaculado-corazon/index.html', 'juegos/misericordia/index.html',
  'juegos/sagrado-corazon/index.html', 'juegos/san-judas/index.html',
];

test('los scripts objetivo llevan defer en las 51 páginas modificadas', () => {
  const files = Object.keys(DEFER_PLAN);
  expect(files.length).toBe(51);
  for (const [file, wanted] of Object.entries(DEFER_PLAN)) {
    const tags = scriptTags(read(file));
    for (const base of wanted) {
      const tag = tags.find(t => t.base === base);
      expect(tag, `${file}: falta ${base}`).toBeTruthy();
      expect(tag.defer, `${file}: ${base} sin defer`).toBe(true);
    }
  }
});

test('los scripts con dependencia de parseo quedan clásicos, sin defer', () => {
  for (const [file, classics] of Object.entries(CLASSIC_PLAN)) {
    const tags = scriptTags(read(file));
    for (const base of classics) {
      const tag = tags.find(t => t.base === base);
      expect(tag, `${file}: falta ${base}`).toBeTruthy();
      expect(tag.defer, `${file}: ${base} no debe llevar defer`).toBe(false);
    }
  }
});

test('las páginas delicadas (privado y juegos) no llevan ningún defer nuevo', () => {
  for (const file of UNTOUCHED) {
    const tags = scriptTags(read(file));
    for (const tag of tags) {
      expect(tag.defer, `${file}: ${tag.base} no debía tocarse`).toBe(false);
    }
  }
});

test('el header estándar sigue presente en las páginas modificadas', () => {
  for (const file of Object.keys(DEFER_PLAN)) {
    const html = read(file);
    expect(html, `${file}: falta #langToggle`).toContain('id="langToggle"');
    expect(html, `${file}: falta #hamburgerBtn`).toContain('id="hamburgerBtn"');
  }
});

test('las imágenes bajo el primer pantallazo llevan lazy y el héroe no', () => {
  const lazyImgs = {
    'index.html': ['/assets/images/jovenes.svg'],
    'misericordia/index.html': [
      '/assets/images/sanmiguel.svg',
      '/assets/images/providencia.svg',
    ],
    'reconciliacion/index.html': [
      '/assets/images/misericordia.svg',
      '/assets/images/providencia.svg',
    ],
  };
  for (const [file, srcs] of Object.entries(lazyImgs)) {
    const imgs = [...read(file).matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
    for (const src of srcs) {
      const img = imgs.find(t => t.includes(`src="${src}"`) && !t.includes('mer-hero') && !t.includes('rec-hero'));
      expect(img, `${file}: falta img ${src}`).toBeTruthy();
      expect(img, `${file}: ${src} sin lazy`).toContain('loading="lazy"');
      expect(img, `${file}: ${src} sin decoding async`).toContain('decoding="async"');
    }
  }
  // La segunda aparición de misericordia.svg en misericordia (bajo el héroe) también es lazy;
  // la primera (icono junto al título) y los héroes de cada página, no.
  const mis = [...read('misericordia/index.html').matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  const mercyCopies = mis.filter(t => t.includes('src="/assets/images/misericordia.svg"'));
  expect(mercyCopies.some(t => t.includes('loading="lazy"'))).toBe(true);
  expect(mis.find(t => t.includes('mer-icon'))).not.toContain('loading="lazy"');
  expect(mis.find(t => t.includes('mer-hero-art'))).not.toContain('loading="lazy"');
  const rec = [...read('reconciliacion/index.html').matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  expect(rec.find(t => t.includes('rec-hero-art'))).not.toContain('loading="lazy"');
  const home = [...read('index.html').matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  expect(home.find(t => t.includes('featured-mercy-img'))).not.toContain('loading="lazy"');
});

// ── Comportamiento real en el navegador ──

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try { localStorage.setItem('tup_lang', 'es'); } catch (e) {}
  });
});

for (const ruta of ['/', '/maria/', '/emergencias/', '/adoracion/', '/misericordia/', '/reconciliacion/']) {
  test(`con defer el menú y el idioma funcionan en ${ruta}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(ruta);
    await expect(page.locator('#langToggle')).toBeVisible();
    await expect(page.locator('#hamburgerBtn')).toBeVisible();

    // El botón de idioma (diferido o clásico según la página) cambia el idioma.
    // Va primero: con el menú abierto, su capa cubre el header y tapa el botón.
    const before = await page.evaluate(() => document.documentElement.lang);
    await page.locator('#langToggle').click();
    await expect.poll(() => page.evaluate(() => document.documentElement.lang)).not.toBe(before);

    // menu.js (diferido) crea el #sideNav y el botón lo abre.
    await expect(page.locator('#sideNav')).toHaveCount(1);
    expect(await page.locator('#sideNav a').count()).toBeGreaterThan(0);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav')).toHaveClass(/open/);
    await expect(page.locator('#hamburgerBtn')).toHaveAttribute('aria-expanded', 'true');

    expect(errors, `errores JS en ${ruta}: ${errors.join(' | ')}`).toEqual([]);
  });
}

test('en la portada el orden de los scripts diferidos se conserva', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/');
  const state = await page.evaluate(() => ({
    menu: typeof window.initSiteMenu,
    access: typeof window.tupPrivateAccess,
    entries: Array.isArray(window.tupPrivateSearchEntries),
  }));
  expect(state.menu).toBe('function');
  expect(state.access).toBe('object');
  expect(state.entries).toBe(true);
  expect(errors).toEqual([]);
});

test('sin desborde horizontal a 320 px en las páginas tocadas', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // /reconciliacion/ queda fuera de esta lista: ya desbordaba 66 px a 320 px
  // ANTES de este cambio (verificado quitando solo los atributos nuevos) y
  // su corrección está pendiente de decisión de Guillermo. No es de esta tarea.
  for (const ruta of ['/', '/maria/', '/adoracion/', '/misericordia/']) {
    await page.goto(ruta);
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `desborde en ${ruta}`).toBeLessThanOrEqual(0);
  }
});
