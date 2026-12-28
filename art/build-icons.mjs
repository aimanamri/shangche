// Draws the app icons with Pixelbolt and the social image with the browser of Playwright.
// Run: node art/build-icons.mjs
// PIXELBOLT = path of the Pixelbolt checkout (default: ~/Desktop/Pixelbolt).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const PIXELBOLT = process.env.PIXELBOLT ?? join(homedir(), 'Desktop/Pixelbolt');
const { renderProject, scalePixels, encodePNG } = await import(pathToFileURL(join(PIXELBOLT, 'src/index.js')));
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '../public'), OUT = join(PUBLIC, 'icons');
mkdirSync(OUT, { recursive: true });

const palette = { y: '#ffb703', o: '#fb8500', n: '#023047', r: '#219ebc', s: '#8ecae6', w: '#ffffff' };
const rect = (x, y, w, h, color) => ({ op: 'rect', x, y, w, h, color });

// Front of a train on a yellow sign. `m` is the free space around it: Android cuts the corners of an icon.
const front = (m) => [
  rect(0, 0, 200, 200, 'y'),
  rect(m + 3, m + 0, 14, 1, 'n'), rect(m + 2, m + 1, 16, 1, 'n'), rect(m + 1, m + 2, 18, 17, 'n'),
  rect(m + 3, m + 1, 14, 1, 'w'), rect(m + 2, m + 2, 16, 16, 'w'),
  rect(m + 6, m + 2, 8, 2, 'n'), rect(m + 7, m + 3, 6, 1, 'o'),
  rect(m + 3, m + 5, 14, 6, 'n'), rect(m + 4, m + 6, 12, 4, 's'), rect(m + 10, m + 5, 1, 6, 'n'), rect(m + 5, m + 6, 2, 1, 'w'), rect(m + 12, m + 6, 2, 1, 'w'),
  rect(m + 2, m + 12, 16, 2, 'o'),
  rect(m + 3, m + 15, 3, 2, 'y'), rect(m + 14, m + 15, 3, 2, 'y'), rect(m + 8, m + 15, 4, 2, 'r'),
  rect(m + 2, m + 18, 16, 1, 'n'), rect(m + 4, m + 19, 3, 1, 'n'), rect(m + 13, m + 19, 3, 1, 'n'),
];
const small = [
  rect(0, 0, 16, 16, 'y'), rect(3, 1, 10, 1, 'n'), rect(2, 2, 12, 11, 'n'), rect(3, 2, 10, 10, 'w'),
  rect(3, 4, 10, 4, 'n'), rect(4, 5, 8, 2, 's'), rect(3, 9, 10, 1, 'o'), rect(4, 11, 2, 1, 'y'), rect(10, 11, 2, 1, 'y'), rect(4, 13, 2, 1, 'n'), rect(10, 13, 2, 1, 'n'),
];
const draw = (size, ops) => renderProject({ version: 1, name: 'icon', width: size, height: size, palette, frames: [{ name: 'icon', ops }] }).frames[0].data;
const png = (data, size, scale) => {
  const big = scale === 1 ? { data, width: size, height: size } : scalePixels(data, size, size, scale);
  return encodePNG(big.data ?? big, size * scale, size * scale);
};
const save = (file, bytes) => { writeFileSync(file, bytes); console.log(file.slice(PUBLIC.length + 1), bytes.length); };

const main = draw(32, front(6)), apple = draw(30, front(5)), tiny = draw(16, small);
save(join(OUT, 'icon-192.png'), png(main, 32, 6));
save(join(OUT, 'icon-512.png'), png(main, 32, 16));
save(join(OUT, 'apple-touch-icon.png'), png(apple, 30, 6));

// An .ico file is a small list of PNG pictures.
const pictures = [[16, png(tiny, 16, 1)], [32, png(tiny, 16, 2)], [48, png(tiny, 16, 3)]];
const head = Buffer.alloc(6 + 16 * pictures.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(pictures.length, 4);
let offset = head.length;
pictures.forEach(([size, data], i) => {
  const at = 6 + 16 * i;
  head.writeUInt8(size, at); head.writeUInt8(size, at + 1); head.writeUInt16LE(1, at + 4); head.writeUInt16LE(32, at + 6);
  head.writeUInt32LE(data.length, at + 8); head.writeUInt32LE(offset, at + 12);
  offset += data.length;
});
save(join(PUBLIC, 'favicon.ico'), Buffer.concat([head, ...pictures.map(([, d]) => d)]));

const inner = draw(24, front(2)); // less free space, because a browser tab does not cut the corners
let shapes = '';
for (let y = 0; y < 24; y++) for (let x = 0; x < 24; ) {
  const at = (i) => [...inner.subarray((y * 24 + i) * 4, (y * 24 + i) * 4 + 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
  const color = at(x); let w = 1;
  while (x + w < 24 && at(x + w) === color) w++;
  if (color !== 'ffb703') shapes += `<path fill="#${color}" d="M${x} ${y}h${w}v1h-${w}z"/>`;
  x += w;
}
save(join(PUBLIC, 'favicon.svg'), Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges"><rect width="24" height="24" rx="4" fill="#ffb703"/>${shapes}</svg>`));

// Social image, 1200 x 630
const file = (path, type) => `data:${type};base64,${readFileSync(join(PUBLIC, path)).toString('base64')}`;
const art = (name) => file(`art/${name}-dusk.png`, 'image/png');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  @font-face { font-family: Overpass; src: url(${file('fonts/overpass-latin.woff2', 'font/woff2')}); font-weight: 100 900; }
  body { margin: 0; width: 1200px; height: 630px; position: relative; overflow: hidden; font-family: Overpass, sans-serif; background: linear-gradient(#b0daee 0 22%, #ffe6a8 0 40%, #ffc842 0 56%, #ffb703 0 72%, #fb8500 0); }
  div { position: absolute; image-rendering: pixelated; }
  .l { left: 0; right: 0; background-position: 50% 0; }
  .sign { left: 60px; top: 56px; background: #023047; color: #fff; padding: 34px 44px 30px; border-bottom: 18px solid #ffb703; border-radius: 12px; }
  h1 { margin: 0; font-size: 104px; line-height: 1; font-weight: 800; } h1 span { font-family: 'PingFang SC', sans-serif; font-weight: 600; color: #ffb703; }
  p { margin: 18px 0 0; font-size: 42px; font-weight: 600; }
</style>
<div class="l" style="bottom:96px;height:336px;background-image:url(${art('far')});background-size:3840px 336px;background-position:calc(50% + 410px) 0"></div>
<div class="l" style="bottom:72px;height:176px;background-image:url(${art('near')});background-size:3840px 176px"></div>
<div class="l" style="bottom:0;height:152px;background-image:url(${art('viaduct')});background-size:256px 152px"></div>
<div style="left:420px;bottom:148px;width:688px;height:84px;background:url(${art('train')}) 0 0/688px 168px"></div>
<div class="l" style="bottom:0;height:104px;background-image:url(${art('trees')});background-size:1920px 104px"></div>
<div class="sign"><h1><span>上车</span> Shangche</h1><p>Mandarin practice for your train ride</p></div>`);
await page.evaluate(() => document.fonts.ready);
save(join(OUT, 'og.png'), await page.screenshot({ type: 'png' }));
await browser.close();
