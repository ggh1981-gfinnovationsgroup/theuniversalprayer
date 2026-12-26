const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const worker = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function listEntries(name) {
  const start = worker.indexOf(`const ${name} = [`);
  expect(start, name).toBeGreaterThan(-1);
  const end = worker.indexOf('];', start);
  const block = worker.slice(start, end);
  return {
    block,
    urls: [...block.matchAll(/'([^']+)'/g)].map(m => m[1]),
    hasAdorationSpread: block.includes('...OFFLINE_ADORATION_DAYS'),
  };
}

test('la versión de caché sube un solo paso a tup-v372', () => {
  expect(worker).toContain("const CACHE = 'tup-v372';");
});

test('la precarga esencial es corta y cubre lo mínimo para abrir la app', () => {
  const essential = listEntries('PRECACHE_ESSENTIAL_URLS');
  expect(essential.urls.length).toBeLessThanOrEqual(20);
  for (const url of [
    '/',
    '/index.html',
    '/404.html',
    '/manifest.json',
    '/assets/images/icon.svg',
    '/assets/css/styles.css',
    '/assets/js/main.js',
    '/assets/js/menu.js',
    '/assets/js/private-search-data.js',
  ]) {
    expect(essential.urls, url).toContain(url);
  }
});

test('la lista secundaria conserva todo el resto del contenido sin conexión', () => {
  const essential = listEntries('PRECACHE_ESSENTIAL_URLS');
  const secondary = listEntries('PRECACHE_SECONDARY_URLS');
  expect(secondary.hasAdorationSpread).toBe(true);
  expect(secondary.urls.length).toBeGreaterThan(600);
  const union = new Set([...essential.urls, ...secondary.urls]);
  for (const url of [
    '/juego/',
    '/juegos/san-judas/game.js',
    '/novena-navidad/',
    '/salmo-51/',
    '/data/sanjudas.json',
    '/data/meses/diciembre.json',
    '/assets/images/sanjudas.svg',
  ]) {
    expect(union.has(url), url).toBe(true);
  }
});

test('la instalación solo espera la lista esencial y la secundaria se llena tras activar', () => {
  const installAt = worker.indexOf("addEventListener('install'");
  const fillSectionAt = worker.indexOf('// ── BACKGROUND FILL', installAt);
  const activateAt = worker.indexOf("addEventListener('activate'");
  const fetchAt = worker.indexOf("addEventListener('fetch'");
  expect(installAt).toBeGreaterThan(-1);
  expect(activateAt).toBeGreaterThan(installAt);
  const installBlock = worker.slice(installAt, fillSectionAt);
  expect(installBlock).toContain('PRECACHE_ESSENTIAL_URLS');
  expect(installBlock).not.toContain('PRECACHE_SECONDARY_URLS');
  const activateBlock = worker.slice(activateAt, fetchAt);
  expect(activateBlock).toContain('fillSecondaryCache()');
  const fillAt = worker.indexOf('function fillSecondaryCache()');
  expect(fillAt).toBeGreaterThan(-1);
  expect(worker.slice(fillAt, activateAt)).toContain('PRECACHE_SECONDARY_URLS');
});

test('la navegación y los archivos centrales usan la carrera con espera máxima corta', () => {
  expect(worker).toContain('const NETWORK_RACE_TIMEOUT_MS = 2500;');
  expect(worker).toContain('Promise.race([networkFetch, timeout])');
  const navigateAt = worker.indexOf("event.request.mode === 'navigate'");
  const coreAt = worker.indexOf('if (isCriticalCore)');
  const swrAt = worker.indexOf('if (isCore || isJson)');
  expect(navigateAt).toBeGreaterThan(-1);
  expect(worker.slice(navigateAt, coreAt)).toContain('networkFirstWithTimeout(event.request)');
  expect(worker.slice(coreAt, swrAt)).toContain('networkFirstWithTimeout(event.request)');
});

// ── Behaviour: run the real fetch handler with a simulated network ──

function makeResponse(body) {
  return {
    status: 200,
    body,
    clone() { return makeResponse(body); },
  };
}

function loadWorker({ fetchImpl, primed }) {
  const store = new Map();
  for (const [url, body] of Object.entries(primed || {})) {
    store.set(url, makeResponse(body));
  }
  const keyOf = req => (typeof req === 'string' ? req : req.url);
  const cacheStub = {
    match: async req => store.get(keyOf(req)),
    put: async (req, res) => { store.set(keyOf(req), res); },
    add: async url => { const res = await fetchImpl(url); store.set(url, res); },
    addAll: async () => {},
  };
  const handlers = {};
  const sandbox = {
    self: {
      addEventListener: (name, fn) => { handlers[name] = fn; },
      skipWaiting: () => {},
      clients: { claim: async () => {} },
    },
    caches: {
      open: async () => cacheStub,
      keys: async () => [],
      delete: async () => true,
      match: async req => store.get(keyOf(req)),
    },
    fetch: fetchImpl,
    Request: class Request {
      constructor(url, opts) { this.url = url; Object.assign(this, opts); }
    },
    URL,
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(worker, sandbox);
  return { handlers, store };
}

function navigate(handlers, url, mode) {
  const event = {
    request: { method: 'GET', url, mode: mode || 'navigate' },
    result: null,
    respondWith(promise) { this.result = promise; },
  };
  handlers.fetch(event);
  return event.result;
}

const PAGE = 'https://theuniversalprayer.com/novena-navidad/';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

test('con red rápida la navegación sirve la página fresca en la primera apertura', async () => {
  const { handlers, store } = loadWorker({
    primed: { [PAGE]: 'copia anterior' },
    fetchImpl: async () => { await delay(30); return makeResponse('página nueva'); },
  });
  const started = Date.now();
  const response = await navigate(handlers, PAGE);
  expect(response.body).toBe('página nueva');
  expect(Date.now() - started).toBeLessThan(2500);
  expect(store.get(PAGE).body).toBe('página nueva');
});

test('con red lenta la navegación sirve la copia guardada y actualiza la caché detrás', async () => {
  test.setTimeout(30_000);
  let networkDone;
  const networkFinished = new Promise(resolve => { networkDone = resolve; });
  const { handlers, store } = loadWorker({
    primed: { [PAGE]: 'copia anterior' },
    fetchImpl: async () => {
      await delay(3200);
      networkDone();
      return makeResponse('página nueva');
    },
  });
  const started = Date.now();
  const response = await navigate(handlers, PAGE);
  const elapsed = Date.now() - started;
  expect(response.body).toBe('copia anterior');
  expect(elapsed).toBeLessThan(3200);
  await networkFinished;
  await delay(50);
  expect(store.get(PAGE).body).toBe('página nueva');
});

test('sin conexión la navegación sirve la copia guardada', async () => {
  const { handlers } = loadWorker({
    primed: { [PAGE]: 'copia anterior' },
    fetchImpl: async () => { throw new Error('offline'); },
  });
  const response = await navigate(handlers, PAGE);
  expect(response.body).toBe('copia anterior');
});

test('sin copia guardada la navegación espera a la red aunque tarde', async () => {
  test.setTimeout(30_000);
  const { handlers } = loadWorker({
    primed: {},
    fetchImpl: async () => { await delay(3200); return makeResponse('página nueva'); },
  });
  const response = await navigate(handlers, PAGE);
  expect(response.body).toBe('página nueva');
});

test('un archivo central también se sirve de la copia cuando la red es lenta', async () => {
  test.setTimeout(30_000);
  const asset = 'https://theuniversalprayer.com/assets/js/menu.js';
  const { handlers } = loadWorker({
    primed: { [asset]: 'menu anterior' },
    fetchImpl: async () => { await delay(3200); return makeResponse('menu nuevo'); },
  });
  const started = Date.now();
  const response = await navigate(handlers, asset, 'no-cors');
  expect(response.body).toBe('menu anterior');
  expect(Date.now() - started).toBeLessThan(3200);
});
