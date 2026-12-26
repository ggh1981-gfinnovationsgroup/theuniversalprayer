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

test('la versión de caché sube un solo paso a tup-v375', () => {
  expect(worker).toContain("const CACHE = 'tup-v375';");
});

test('la precarga esencial es corta y cubre lo mínimo para abrir la app', () => {
  const essential = listEntries('PRECACHE_ESSENTIAL_URLS');
  // 21 entradas: las 16 de antes más los 5 paquetes. Los scripts sueltos
  // se quedan porque las páginas no empaquetadas los siguen cargando.
  expect(essential.urls.length).toBeLessThanOrEqual(25);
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
    '/assets/js/bundle-home.js',
    '/assets/js/bundle-main.js',
    '/assets/js/bundle-ninos.js',
    '/assets/js/bundle-menu-tts.js',
    '/assets/js/bundle-adoracion33.js',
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

test('el llenado secundario es educado con la conexión: espera, tandas con pausa y salto en red lenta', () => {
  expect(worker).toContain('const SECONDARY_FILL_INITIAL_DELAY_MS = 30000;');
  expect(worker).toContain('const SECONDARY_FILL_BATCH_SIZE = 3;');
  expect(worker).toContain('const SECONDARY_FILL_BATCH_PAUSE_MS = 5000;');
  const fillAt = worker.indexOf('function fillSecondaryCache()');
  const activateAt = worker.indexOf("addEventListener('activate'");
  const fillBlock = worker.slice(fillAt, activateAt);
  expect(fillBlock).toContain('connectionAllowsBackgroundFill()');
  expect(fillBlock).toContain('await wait(SECONDARY_FILL_INITIAL_DELAY_MS)');
  expect(fillBlock).toContain('await wait(SECONDARY_FILL_BATCH_PAUSE_MS)');
  expect(worker).toContain('connection.saveData');
  expect(worker).toContain("['slow-2g', '2g', '3g']");
  expect(worker).toContain('connection.effectiveType');
});

// ── Behaviour: run the real fetch handler with a simulated network ──

function makeResponse(body) {
  return {
    status: 200,
    body,
    clone() { return makeResponse(body); },
  };
}

function loadWorker({ fetchImpl, primed, navigator, setTimeoutImpl }) {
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
    navigator: navigator || {},
    setTimeout: setTimeoutImpl || setTimeout,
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

// ── Behaviour: the polite background fill of the secondary list ──

function recordingTimers() {
  const requested = [];
  const impl = (fn, ms, ...args) => {
    requested.push(ms);
    return setTimeout(fn, 0, ...args);
  };
  impl.requested = requested;
  return impl;
}

function activate(handlers) {
  const event = { waited: null, waitUntil(promise) { this.waited = promise; } };
  handlers.activate(event);
  return event.waited;
}

async function waitFor(condition, timeoutMs) {
  const started = Date.now();
  while (!condition()) {
    if (Date.now() - started > timeoutMs) return false;
    await delay(25);
  }
  return true;
}

test('el llenado espera al arrancar, avanza en tandas con pausa y conserva toda la lista', async () => {
  test.setTimeout(60_000);
  const timers = recordingTimers();
  let fetchCalls = 0;
  const { handlers, store } = loadWorker({
    primed: {},
    navigator: { connection: { effectiveType: '4g', saveData: false } },
    setTimeoutImpl: timers,
    fetchImpl: async url => { fetchCalls += 1; return makeResponse(`contenido ${url}`); },
  });
  activate(handlers);
  const secondary = listEntries('PRECACHE_SECONDARY_URLS');
  const expected = new Set(secondary.urls).size;
  const done = await waitFor(() => store.size >= expected, 30_000);
  expect(done).toBe(true);
  expect(fetchCalls).toBeGreaterThanOrEqual(expected);
  expect(timers.requested[0]).toBe(30000);
  const pauses = timers.requested.filter(ms => ms === 5000).length;
  expect(pauses).toBeGreaterThan(100);
});

test('el llenado se salta por completo en una conexión lenta', async () => {
  let fetchCalls = 0;
  const { handlers, store } = loadWorker({
    primed: {},
    navigator: { connection: { effectiveType: '3g', saveData: false } },
    setTimeoutImpl: recordingTimers(),
    fetchImpl: async url => { fetchCalls += 1; return makeResponse(`contenido ${url}`); },
  });
  activate(handlers);
  await delay(300);
  expect(fetchCalls).toBe(0);
  expect(store.size).toBe(0);
});

test('el llenado se salta por completo con el ahorro de datos activo', async () => {
  let fetchCalls = 0;
  const { handlers, store } = loadWorker({
    primed: {},
    navigator: { connection: { effectiveType: '4g', saveData: true } },
    setTimeoutImpl: recordingTimers(),
    fetchImpl: async url => { fetchCalls += 1; return makeResponse(`contenido ${url}`); },
  });
  activate(handlers);
  await delay(300);
  expect(fetchCalls).toBe(0);
  expect(store.size).toBe(0);
});

test('si una tanda falla por red, el llenado se detiene sin insistir', async () => {
  let fetchCalls = 0;
  const { handlers, store } = loadWorker({
    primed: {},
    navigator: { connection: { effectiveType: '4g', saveData: false } },
    setTimeoutImpl: recordingTimers(),
    fetchImpl: async url => {
      fetchCalls += 1;
      if (fetchCalls === 2) throw new Error('red caída');
      return makeResponse(`contenido ${url}`);
    },
  });
  activate(handlers);
  await delay(400);
  expect(fetchCalls).toBe(3);
  expect(store.size).toBeLessThanOrEqual(3);
});
