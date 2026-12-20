const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const worker = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

test('la navegación pide la página fresca y solo usa la copia guardada sin conexión', () => {
  const navigateAt = worker.indexOf("event.request.mode === 'navigate'");
  const staleAt = worker.indexOf('if (isCore || isJson)');
  expect(navigateAt).toBeGreaterThan(-1);
  expect(navigateAt).toBeLessThan(staleAt);
  const branch = worker.slice(navigateAt, staleAt);
  expect(branch).toContain("fetch(event.request, { cache: 'no-store' })");
  expect(branch).toContain('cache.match(event.request, { ignoreSearch: true })');
});
