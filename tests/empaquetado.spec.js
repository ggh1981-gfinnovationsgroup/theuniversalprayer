// Empaquetado: las páginas con scripts diferidos uniformes cargan UN solo
// paquete (assets/js/bundle-*.js, generado por tools/build-bundles.js) en
// vez de los scripts sueltos, en el mismo orden de ejecución. La portada
// pasa así a 4 pedidos críticos en su primera carga (HTML, CSS, paquete y
// manifest). Las páginas con dependencias delicadas (prayer-share clásico,
// adoración principal, privado, juegos) quedan fuera y siguen sueltas.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function scriptTags(html) {
  return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].map(m => ({
    src: m[1],
    base: m[1].split('/').pop(),
    defer: /\bdefer\b/.test(m[0]),
  }));
}

// Página -> paquete y scripts sueltos que ya no debe cargar como etiquetas.
// share.js y font-size.js nunca fueron etiquetas (menu.js los inyectaba en
// tiempo de ejecución); viajan dentro del paquete, tras menu.js.
const BUNDLE_PLAN = {
  'index.html': {
    bundle: 'bundle-home.js',
    gone: ['menu.js', 'main.js', 'private-access.js', 'private-search-data.js', 'private-search.js', 'share.js', 'font-size.js'],
  },
  'historias/index.html': { bundle: 'bundle-main.js', gone: ['menu.js', 'main.js', 'share.js', 'font-size.js'] },
  'intercesor/index.html': { bundle: 'bundle-main.js', gone: ['menu.js', 'main.js', 'share.js', 'font-size.js'] },
  'ninos/index.html': { bundle: 'bundle-ninos.js', gone: ['tts-wake-lock.js', 'ninos.js', 'menu.js', 'share.js', 'font-size.js'] },
  'adoracion/33dias/index.html': {
    bundle: 'bundle-adoracion33.js',
    gone: ['native-share.js', 'adoracion-share.js', 'menu.js', 'share.js', 'font-size.js'],
  },
};
for (const d of ['bella-virtud', 'control-y-confianza', 'desierto', 'medalla-milagrosa',
  'medalla-san-benito', 'oraciones-proteccion', 'rosario-san-jose', 'salmos-diarios',
  'tentaciones', 'viacrucis']) {
  BUNDLE_PLAN[`${d}/index.html`] = {
    bundle: 'bundle-menu-tts.js',
    gone: ['menu.js', 'tts-wake-lock.js', 'share.js', 'font-size.js'],
  };
}

const BUNDLES = [...new Set(Object.values(BUNDLE_PLAN).map(p => p.bundle))];

test('los paquetes están al día contra sus archivos fuente', () => {
  const out = execFileSync('node', [path.join(root, 'tools', 'build-bundles.js'), '--check'], { encoding: 'utf8' });
  for (const bundle of BUNDLES) expect(out).toContain(`ok      ${bundle}`);
});

test('las 15 páginas empaquetadas cargan un solo paquete diferido y ningún suelto de su grupo', () => {
  const files = Object.keys(BUNDLE_PLAN);
  expect(files.length).toBe(15);
  for (const [file, plan] of Object.entries(BUNDLE_PLAN)) {
    const tags = scriptTags(read(file));
    const bundleTags = tags.filter(t => t.base === plan.bundle);
    expect(bundleTags.length, `${file}: debe cargar ${plan.bundle} una sola vez`).toBe(1);
    expect(bundleTags[0].defer, `${file}: ${plan.bundle} sin defer`).toBe(true);
    for (const base of plan.gone) {
      expect(tags.find(t => t.base === base), `${file}: ${base} ya no debe cargarse suelto`).toBeFalsy();
    }
    // El header estándar sigue presente.
    const html = read(file);
    expect(html, `${file}: falta #langToggle`).toContain('id="langToggle"');
    expect(html, `${file}: falta #hamburgerBtn`).toContain('id="hamburgerBtn"');
  }
});

test('las páginas delicadas no cargan ningún paquete', () => {
  for (const file of [
    'maria/index.html', 'emergencias/index.html', 'magnificat/index.html',
    'pasion/index.html', 'vuelvo-al-padre/index.html', 'adoracion/index.html',
    'privado/suenos/index.html', 'juego/index.html', 'juegos/index.html',
  ]) {
    const tags = scriptTags(read(file));
    expect(tags.some(t => t.base.startsWith('bundle-')), `${file}: no debe cargar paquetes`).toBe(false);
  }
  // María conserva su esquema anterior: menu y native-share diferidos y
  // prayer-share clásico (su inline lo usa en tiempo de parseo).
  const maria = scriptTags(read('maria/index.html'));
  expect(maria.find(t => t.base === 'menu.js').defer).toBe(true);
  expect(maria.find(t => t.base === 'native-share.js').defer).toBe(true);
  expect(maria.find(t => t.base === 'prayer-share.js').defer).toBe(false);
});

test('sw.js precarga los paquetes y los trata como archivos centrales', () => {
  const worker = read('sw.js');
  const essential = worker.slice(worker.indexOf('const PRECACHE_ESSENTIAL_URLS'), worker.indexOf('];', worker.indexOf('const PRECACHE_ESSENTIAL_URLS')));
  const critical = worker.slice(worker.indexOf('const CRITICAL_CORE_URLS'), worker.indexOf(']);', worker.indexOf('const CRITICAL_CORE_URLS')));
  for (const bundle of BUNDLES) {
    expect(essential, `esencial sin ${bundle}`).toContain(`/assets/js/${bundle}`);
    expect(critical, `críticos sin ${bundle}`).toContain(`/assets/js/${bundle}`);
  }
  // Los sueltos se quedan: las páginas no empaquetadas los siguen cargando.
  for (const loose of ['/assets/js/menu.js', '/assets/js/main.js', '/assets/js/prayer-share.js', '/assets/js/private-access.js']) {
    expect(essential, `esencial perdió ${loose}`).toContain(loose);
  }
});

// ── Comportamiento real en el navegador ──

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try { localStorage.setItem('tup_lang', 'es'); } catch (e) {}
  });
});

function watchRequests(page, baseURL) {
  const origin = new URL(baseURL).origin;
  const seen = [];
  page.on('request', req => {
    const url = new URL(req.url());
    if (url.origin === origin) seen.push({ type: req.resourceType(), path: url.pathname });
  });
  return seen;
}

test('la portada hace como máximo 4 pedidos críticos en su primera carga', async ({ page, baseURL }) => {
  const seen = watchRequests(page, baseURL);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/');
  await page.waitForTimeout(1000);
  const critical = seen.filter(r => ['document', 'stylesheet', 'script', 'manifest'].includes(r.type));
  const paths = critical.map(r => r.path);
  // HTML, CSS, el paquete y (donde el navegador lo pide) el manifest.
  expect(critical.length, `pedidos críticos: ${paths.join(', ')}`).toBeLessThanOrEqual(4);
  expect(paths.filter(p => p === '/assets/js/bundle-home.js').length).toBe(1);
  expect(paths).toContain('/assets/css/styles.css');
  for (const loose of ['menu.js', 'main.js', 'private-access.js', 'private-search-data.js', 'private-search.js', 'share.js', 'font-size.js']) {
    expect(seen.some(r => r.path === `/assets/js/${loose}`), `la portada pidió ${loose} suelto`).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('en la portada el paquete conserva el orden y trae compartir y tamaño de letra', async ({ page }) => {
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
  // share.js y font-size.js viajan dentro del paquete: sus controles existen
  // sin que menu.js haya tenido que pedirlos por separado.
  await expect(page.locator('.tup-page-share-button')).toHaveCount(1);
  await expect(page.locator('header.site-header .tup-font-size')).toHaveCount(1);
  // El idioma cambia y el menú abre, como con los scripts sueltos (primero
  // el idioma: con el menú abierto, su capa tapa el botón del header).
  const before = await page.evaluate(() => document.documentElement.lang);
  await page.locator('#langToggle').click();
  await expect.poll(() => page.evaluate(() => document.documentElement.lang)).not.toBe(before);
  await expect(page.locator('#sideNav')).toHaveCount(1);
  await page.locator('#hamburgerBtn').click();
  await expect(page.locator('#sideNav')).toHaveClass(/open/);
  expect(errors, `errores JS en la portada: ${errors.join(' | ')}`).toEqual([]);
});

// FALLO PREEXISTENTE declarado, no causado por el empaquetado: en
// /adoracion/33dias/ el script inline llama window.tup33Share.attach(...)
// en tiempo de parseo, antes de que adoracion-share.js (diferido) ejecute,
// y eso ya lanzaba "Cannot read properties of undefined (reading 'attach')"
// con el esquema anterior de scripts sueltos (verificado restaurando ese
// esquema: el mismo error, y tup33Share acaba definido). La corrección de
// ese inline es tema aparte, pendiente de decisión; aquí solo se exige que
// el paquete no agregue errores nuevos en esa página.
const KNOWN_PREEXISTING = {
  '/adoracion/33dias/': [/reading 'attach'/],
};

for (const [ruta, bundle] of [
  ['/historias/', 'bundle-main.js'],
  ['/intercesor/', 'bundle-main.js'],
  ['/ninos/', 'bundle-ninos.js'],
  ['/bella-virtud/', 'bundle-menu-tts.js'],
  ['/adoracion/33dias/', 'bundle-adoracion33.js'],
]) {
  test(`la página empaquetada ${ruta} pide su paquete y funciona`, async ({ page, baseURL }) => {
    const seen = watchRequests(page, baseURL);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(ruta);
    await page.waitForTimeout(500);
    expect(seen.filter(r => r.path.endsWith(`/assets/js/${bundle}`)).length, `${ruta}: su paquete`).toBe(1);
    expect(seen.some(r => r.path === '/assets/js/menu.js'), `${ruta}: pidió menu.js suelto`).toBe(false);
    await expect(page.locator('#langToggle')).toBeVisible();
    await expect(page.locator('#hamburgerBtn')).toBeVisible();
    const before = await page.evaluate(() => document.documentElement.lang);
    await page.locator('#langToggle').click();
    await expect.poll(() => page.evaluate(() => document.documentElement.lang)).not.toBe(before);
    await expect(page.locator('#sideNav')).toHaveCount(1);
    expect(await page.locator('#sideNav a').count()).toBeGreaterThan(0);
    await page.locator('#hamburgerBtn').click();
    await expect(page.locator('#sideNav')).toHaveClass(/open/);
    const known = KNOWN_PREEXISTING[ruta] || [];
    const nuevos = errors.filter(e => !known.some(re => re.test(e)));
    expect(nuevos, `errores JS nuevos en ${ruta}: ${nuevos.join(' | ')}`).toEqual([]);
  });
}

test('sin desborde horizontal a 320 px en las páginas empaquetadas de muestra', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const ruta of ['/', '/historias/', '/ninos/', '/bella-virtud/', '/adoracion/33dias/']) {
    await page.goto(ruta);
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `desborde en ${ruta}`).toBeLessThanOrEqual(0);
  }
});
