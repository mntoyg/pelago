import { test, expect } from '@playwright/test';

const THAI = /[\u0E00-\u0E7F]/;
const screens = ['survey', 'go', 'route', 'sea', 'fuel', 'log', 'fish', 'data', 'price', 'bloom', 'pins', 'sos', 'admin'];

test('english mode has no Thai letters in the page text', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pelago-lang', 'en'));
  await page.goto('/');
  await page.waitForSelector('#map-list button');
  for (const key of screens) {
    await page.evaluate(name => window.show(name), key);
    const text = await page.locator('body').innerText();
    const found = text.match(THAI);
    expect(found, key + ' leaked ' + (found || []).slice(0, 8).join('')).toBeNull();
  }
  await page.evaluate(() => { window.show('survey'); window.go('th', 0, 0); });
  await page.waitForSelector('#pop .trial');
  const card = await page.locator('body').innerText();
  const cardThai = card.match(THAI);
  expect(cardThai, 'spot card leaked ' + (cardThai || []).slice(0, 8).join('')).toBeNull();
});
