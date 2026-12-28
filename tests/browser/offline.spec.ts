import { expect, test } from '@playwright/test';
import { errors, lesson, open } from './help';

test('a lesson, a recording and a restart work without a connection', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright cannot control offline workers in WebKit');
  await open(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  // The app downloads the main sounds a few seconds after the start.
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('shangche-audio')).keys()).length), { timeout: 20_000 }).toBe(1);
  await open(page, 'settings');
  await expect(page.locator('.packs')).toContainText('Ready offline');

  await context.setOffline(true);
  const found = errors(page);
  await page.reload();
  await lesson(page, 'food');
  await open(page, 'review');
  await open(page, 'topic/food');
  await expect(page.locator('.page-head')).toContainText('5 of 27');
  // The recording comes from the downloaded file.
  const played = await page.evaluate(() => new Promise<boolean>((done) => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { done(this.src.startsWith('blob:')); return play.call(this); };
    document.querySelector<HTMLElement>('.word')!.click();
    setTimeout(() => document.querySelector<HTMLElement>('dialog .listen')!.click(), 300);
    setTimeout(() => done(false), 4000);
  }));
  expect(played).toBe(true);
  await expect(page.locator('dialog .pad svg').first()).toBeVisible();
  await page.goto('./disclaimer.html');
  await expect(page.locator('h1')).toHaveText('Disclaimer');
  expect(found).toEqual([]);
});
