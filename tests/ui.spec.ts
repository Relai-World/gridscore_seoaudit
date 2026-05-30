// tests/ui.spec.ts
import { test, expect } from '@playwright/test';

test('homepage loads and has title', async ({ page }) => {
  await page.goto('http://localhost:5001');
  // wait for network idle
  await page.waitForLoadState('networkidle');
  // take screenshot for inspection
  await page.screenshot({ path: 'ui-homepage.png', fullPage: true });
  // check that page has some expected element, e.g., h1 or title
  const title = await page.title();
  console.log('Page title:', title);
  // basic assertion that title is non‑empty
  expect(title).not.toBe('');
});
