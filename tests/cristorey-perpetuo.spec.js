const { test, expect } = require('@playwright/test');

// Cristo Rey perpetuo: la portada lo muestra como «Fiesta de hoy» el domingo
// anterior al primer domingo de Adviento de cada año, calculado, no fijo.
// 2026: 22 de noviembre. 2027: 21 de noviembre. 2028: 26 de noviembre.

async function openHomeAt(page, year, monthIndex, day) {
  await page.clock.setFixedTime(new Date(year, monthIndex, day, 12));
  await page.goto('/');
  const section = page.locator('#featuredSecond');
  await expect(section).toBeVisible();
  await expect(section.locator('.featured-second-title[data-lang="es"]')).not.toHaveText('');
  return section;
}

async function featuredState(section) {
  return section.evaluate((node) => {
    const badge = node.querySelector('.featured-second-badge[data-lang="es"]');
    const title = node.querySelector('.featured-second-title[data-lang="es"]');
    return {
      badge: badge ? badge.textContent : '',
      title: title ? title.textContent : '',
    };
  });
}

for (const [year, monthIndex, day] of [[2026, 10, 22], [2027, 10, 21], [2028, 10, 26]]) {
  test(`cristorey perpetuo: el ${year}-${monthIndex + 1}-${day} la portada lo muestra como Fiesta de hoy`, async ({ page }) => {
    const section = await openHomeAt(page, year, monthIndex, day);
    const state = await featuredState(section);
    expect(state.title).toContain('Cristo Rey del Universo');
    expect(state.badge).toContain('Fiesta de hoy');
  });
}

test('cristorey perpetuo: el 2027-11-22 ya no lo muestra como fiesta', async ({ page }) => {
  const section = await openHomeAt(page, 2027, 10, 22);
  const state = await featuredState(section);
  const shownAsFeast = state.title.includes('Cristo Rey') && state.badge.includes('Fiesta de hoy');
  expect(shownAsFeast).toBe(false);
});
