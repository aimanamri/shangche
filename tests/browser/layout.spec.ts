import { expect, test, type Page } from '@playwright/test';
import { errors, open } from './help';

const PAGES = ['', 'learn', 'topic/drinks', 'lesson/drinks', 'talk/drinks', 'tones', 'typing', 'hsk/2', 'check/1', 'review', 'review/listen', 'review/tones', 'review/type', 'review/class', 'watch', 'slang/local', 'slang/net', 'me', 'recap/2026-12', 'settings', 'about', 'unknown'];
const SIZES = [[360, 800], [375, 812], [768, 1024], [1440, 900], [2560, 1440]] as const;

/** Finds layout faults: sideways scroll, small touch targets, small text and weak contrast. */
const faults = (page: Page) => page.evaluate(() => {
  const list: string[] = [], root = document.documentElement;
  if (root.scrollWidth > innerWidth) list.push(`sideways scroll ${root.scrollWidth - innerWidth}px`);
  const h1 = document.querySelectorAll('h1').length;
  if (h1 !== 1) list.push(`${h1} h1`);
  const name = (n: Element) => `${n.tagName.toLowerCase()}.${n.className} "${(n.textContent ?? '').trim().slice(0, 24)}"`;
  const shown = (n: Element) => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden'; };
  for (const n of document.querySelectorAll('a, button, input')) {
    if (!shown(n) || n.matches('.skip')) continue;
    // A link inside a sentence can be smaller (WCAG 2.5.8).
    if (getComputedStyle(n).display === 'inline') continue;
    const box = (n.closest('.search') ?? n).getBoundingClientRect();
    if (box.width < 43.5 || box.height < 43.5) list.push(`small target ${name(n)} ${Math.round(box.width)}x${Math.round(box.height)}`);
    if (!(n.textContent ?? '').trim() && !n.getAttribute('aria-label') && !(n as HTMLInputElement).labels?.length) list.push(`no name ${name(n)}`);
  }
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const rgba = (color: string) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] as [number, number, number, number]; };
  const light = ([r, g, b]: number[]) => { const f = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!); };
  const seen = new Set<string>();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const n = t.parentElement!;
    if (!t.textContent!.trim() || !shown(n) || n.closest('.sr, .skip, script, noscript, :disabled, [aria-disabled="true"], svg')) continue;
    const s = getComputedStyle(n), size = parseFloat(s.fontSize);
    if (size < 13) list.push(`small text ${name(n)} ${size}px`);
    let back: Element | null = n;
    while (back && rgba(getComputedStyle(back).backgroundColor)[3] < 250) back = back.parentElement;
    const a = light(rgba(s.color)), b = light(rgba(back ? getComputedStyle(back).backgroundColor : 'white'));
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) { const key = `contrast ${ratio.toFixed(2)} ${n.tagName}.${n.className} in ${back?.className}`; if (!seen.has(key)) { seen.add(key); list.push(key); } }
  }
  return list;
});

for (const [width, height] of SIZES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`screens at ${width}x${height}, ${colorScheme}`, async ({ page }) => {
      const found = errors(page), all: string[] = [];
      await page.setViewportSize({ width, height });
      // Without the movement, a colour or a size does not change during the check.
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      for (const path of PAGES) {
        await open(page, path);
        await page.waitForTimeout(60);
        all.push(...(await faults(page)).map((f) => `${path || 'today'}: ${f}`));
      }
      await page.goto('./disclaimer.html');
      all.push(...(await faults(page)).map((f) => `disclaimer: ${f}`));
      expect(all).toEqual([]);
      expect(found).toEqual([]);
    });
  }
}

test('the word card has no layout faults on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'topic/drinks');
  for (const word of ['coffee', 'I would like a cup of coffee.']) {
    await page.getByRole('button', { name: word, exact: false }).first().click();
    await expect(page.locator('dialog .pad svg').first()).toBeVisible();
    expect(await faults(page)).toEqual([]);
    expect(await page.locator('dialog').evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
    await page.keyboard.press('Escape');
  }
});

test('the scene moves by itself, and stops when the device asks for less movement', async ({ page }) => {
  await open(page);
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => (a as CSSAnimation).animationName));
  expect(await running()).toEqual(expect.arrayContaining(['ride', 'drift', 'bob']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await running()).toEqual([]);
});

test('each page has its own social text and an image', async ({ page, request }) => {
  const texts: string[] = [];
  for (const path of ['./', './disclaimer.html']) {
    await page.goto(path);
    const meta = (key: string) => page.locator(`meta[property="${key}"], meta[name="${key}"]`).getAttribute('content');
    for (const key of ['og:title', 'og:description', 'og:image', 'og:image:alt', 'og:url', 'og:type', 'twitter:card']) expect(await meta(key), `${path} ${key}`).toBeTruthy();
    const text = (await meta('og:description'))!;
    expect(text.length).toBeLessThanOrEqual(160);
    texts.push(text);
    await expect(page.locator('footer a', { hasText: 'Disclaimer' })).toHaveCount(1);
  }
  expect(new Set(texts).size).toBe(2);
  for (const file of ['sitemap.xml', 'robots.txt', 'llms.txt', 'favicon.ico', 'favicon.svg', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/og.png']) {
    const reply = await request.get(`./${file}`);
    expect(reply.status(), file).toBe(200);
    if (/xml|txt/.test(file)) expect(await reply.text()).not.toContain('%SITE%');
  }
});
