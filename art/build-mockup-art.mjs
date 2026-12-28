// Draws the pixel art for the two mockups with Pixelbolt.
// Run: node art/build-mockup-art.mjs
// PIXELBOLT = path of the Pixelbolt checkout (default: ~/Desktop/Pixelbolt).
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { mkdtempSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIXELBOLT = process.env.PIXELBOLT ?? join(homedir(), 'Desktop/Pixelbolt');
const { renderProject, buildAtlas, encodePNG } = await import(pathToFileURL(join(PIXELBOLT, 'src/index.js')));
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../mockups/art');
mkdirSync(join(OUT, 'a'), { recursive: true });
mkdirSync(join(OUT, 'b'), { recursive: true });

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const [x, y] = [hex(a), hex(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// Small seeded random generator, so each build draws the same city.
const random = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const int = Math.floor;
const rect = (x, y, w, h, color) => ({ op: 'rect', x: int(x), y: int(y), w: int(w), h: int(h), color });
const box = (x, y, w, h, color) => ({ op: 'rect', x, y, w, h, color, filled: false });
const oval = (x, y, w, h, color) => ({ op: 'ellipse', x, y, w, h, color });
const line = (x, y, x2, y2, color) => ({ op: 'line', x, y, x2, y2, color });
const grid = (x, y, rows) => ({ op: 'grid', x, y, rows });

const files = [];
function save(file, width, height, palette, frames, columns) {
  const list = Array.isArray(frames[0]) ? frames : [frames];
  const project = renderProject({
    version: 1, name: 'art', width, height, palette,
    frames: list.map((ops, i) => ({ name: `f${i}`, ops })),
    ...(list.length > 1 && { sheet: { columns: columns ?? list.length, padding: 0 } }),
  });
  const sheet = list.length > 1 ? buildAtlas(project) : { data: project.frames[0].data, width, height };
  const png = encodePNG(sheet.data, sheet.width, sheet.height);
  writeFileSync(join(OUT, file), png);
  files.push([file, `${sheet.width}x${sheet.height}`, png.length]);
}

/* ------------------------------------------------------------------ */
/* Mockup A: Train line. Coolors "Refreshing Summer Fun".              */
/* ------------------------------------------------------------------ */
const A = { sky: '#8ecae6', rail: '#219ebc', navy: '#023047', yellow: '#ffb703', orange: '#fb8500', white: '#ffffff', black: '#000000' };

const timesA = {
  day: {
    f: mix(A.sky, A.rail, 0.42), F: mix(A.sky, A.rail, 0.2), e: mix(A.sky, A.white, 0.3), lit: 0.35,
    n: mix(A.rail, A.navy, 0.2), N: mix(A.rail, A.navy, 0.45), w: mix(A.sky, A.white, 0.35),
    b: mix(A.white, A.sky, 0.25), B: mix(A.sky, A.rail, 0.25), p: mix(A.white, A.sky, 0.6), P: mix(A.sky, A.rail, 0.5),
    t: mix(A.rail, A.navy, 0.62), T: mix(A.rail, A.navy, 0.4), g: mix(A.rail, A.navy, 0.8),
    c: A.white, C: mix(A.white, A.sky, 0.45),
    y: A.white, Y: mix(A.white, A.sky, 0.5), o: A.orange, r: A.rail, k: A.navy, W: A.navy, s: mix(A.navy, A.rail, 0.45), l: A.yellow,
  },
  dusk: {
    f: mix(A.rail, A.navy, 0.35), F: mix(A.rail, A.navy, 0.2), e: A.yellow, lit: 0.4,
    n: mix(A.rail, A.navy, 0.7), N: mix(A.rail, A.navy, 0.85), w: A.yellow,
    b: mix(A.sky, A.navy, 0.3), B: mix(A.sky, A.navy, 0.5), p: mix(A.sky, A.navy, 0.42), P: mix(A.sky, A.navy, 0.62),
    t: mix(A.rail, A.navy, 0.92), T: mix(A.rail, A.navy, 0.75), g: A.navy,
    c: mix(A.yellow, A.white, 0.65), C: mix(A.orange, A.white, 0.35),
    y: mix(A.white, A.yellow, 0.18), Y: mix(A.sky, A.navy, 0.15), o: A.orange, r: A.rail, k: A.navy, W: mix(A.yellow, A.white, 0.4), s: mix(A.navy, A.orange, 0.35), l: A.yellow,
  },
  night: {
    f: mix(A.navy, A.rail, 0.3), F: mix(A.navy, A.rail, 0.42), e: A.yellow, lit: 0.45,
    n: mix(A.navy, A.rail, 0.14), N: mix(A.navy, A.black, 0.2), w: A.yellow,
    b: mix(A.navy, A.sky, 0.42), B: mix(A.navy, A.sky, 0.28), p: mix(A.navy, A.sky, 0.32), P: mix(A.navy, A.sky, 0.2),
    t: mix(A.navy, A.black, 0.42), T: mix(A.navy, A.rail, 0.1), g: mix(A.navy, A.black, 0.55),
    c: mix(A.navy, A.sky, 0.25), C: mix(A.navy, A.sky, 0.16),
    y: mix(A.sky, A.white, 0.5), Y: mix(A.sky, A.navy, 0.3), o: A.orange, r: A.rail, k: mix(A.navy, A.black, 0.4), W: mix(A.yellow, A.white, 0.45), s: mix(A.navy, A.orange, 0.45), l: A.yellow,
  },
};

const CITY = 960;
function farCity(lit) {
  const h = 84, rnd = random(7), ops = [];
  for (let x = 0; x < CITY; ) {
    const centre = Math.abs(x - CITY / 2) < 110;
    const w = 9 + Math.floor(rnd() * 14), top = Math.floor((centre ? 12 : 18) + rnd() * (centre ? 12 : 30));
    ops.push(rect(x, h - top, w, top, 'f'), rect(x, h - top, 2, top, 'F'));
    if (rnd() > 0.6) ops.push(rect(x + Math.floor(w / 2), h - top - 4, 1, 4, 'f'));
    for (let wy = h - top + 3; wy < h - 3; wy += 4)
      for (let wx = x + 3; wx < x + w - 2; wx += 3) if (rnd() < lit * 0.6) ops.push({ op: 'pixel', x: wx, y: wy, color: 'e' });
    x += w + (rnd() > 0.7 ? 2 : 0);
  }
  // Petronas Twin Towers
  const tower = (cx) => {
    const steps = [[13, 34], [11, 44], [9, 52], [7, 58], [5, 63], [3, 67], [1, 77]];
    for (const [w, top] of steps) ops.push(rect(cx - (w - 1) / 2, h - top, w, top, 'f'));
    for (const [w, top] of steps.slice(0, 5)) ops.push(rect(cx - (w - 1) / 2, h - top, 2, top, 'F'));
    for (let y = h - 60; y < h - 4; y += 3) ops.push(rect(cx - 1, y, 3, 1, 'e'));
  };
  tower(462); tower(482);
  ops.push(rect(468, h - 31, 9, 2, 'F'), line(470, h - 24, 472, h - 29, 'F'), line(475, h - 24, 473, h - 29, 'F'));
  // KL Tower
  ops.push(rect(531, h - 50, 3, 50, 'f'), rect(531, h - 50, 1, 50, 'F'), oval(525, h - 58, 15, 8, 'f'), rect(526, h - 55, 13, 1, 'e'), rect(528, h - 61, 9, 3, 'f'), rect(532, h - 72, 1, 11, 'f'));
  // Merdeka 118
  for (let i = 0; i < 12; i++) ops.push(rect(411 + Math.floor(i / 3), h - 14 - i * 5, 15 - Math.floor(i / 2), 14 + i * 5, 'f'));
  for (let i = 0; i < 12; i++) ops.push(line(411 + Math.floor(i / 3), h - 10 - i * 5, 414 + Math.floor(i / 3), h - 14 - i * 5, 'F'));
  ops.push(rect(417, h - 82, 1, 14, 'f'));
  for (let y = h - 62; y < h - 6; y += 5) ops.push(rect(417, y, 4, 1, 'e'));
  return ops;
}
function nearCity(lit) {
  const h = 44, rnd = random(23), ops = [];
  for (let x = 0; x < CITY; ) {
    const centre = Math.abs(x - CITY / 2) < 100;
    const w = 16 + Math.floor(rnd() * 16), top = Math.floor((centre ? 13 : 16) + rnd() * (centre ? 7 : 24));
    ops.push(rect(x, h - top, w, top, 'n'), rect(x + w - 3, h - top, 3, top, 'N'), rect(x, h - top, w, 1, 'N'));
    if (rnd() > 0.55) ops.push(rect(x + 4, h - top - 4, 6, 4, 'N')); // water tank
    for (let wy = h - top + 4; wy < h - 4; wy += 5)
      for (let wx = x + 3; wx < x + w - 6; wx += 4) if (rnd() < lit) ops.push(rect(wx, wy, 2, 2, 'w'));
    x += w + 1 + (rnd() > 0.75 ? 3 : 0);
  }
  return ops;
}
const viaduct = () => [
  rect(0, 0, 64, 2, 'b'), rect(0, 2, 64, 5, 'p'), rect(0, 7, 64, 2, 'P'), rect(0, 9, 64, 1, 'B'),
  rect(31, 2, 1, 5, 'P'), rect(63, 2, 1, 5, 'P'),
  rect(22, 10, 20, 2, 'B'), rect(24, 12, 16, 2, 'P'), rect(27, 14, 10, 24, 'p'), rect(34, 14, 3, 24, 'P'),
];
function train(doorsOpen) {
  const ops = [];
  const heads = [[8, 22, 36, 48], [6, 24, 33, 47], [10, 19, 38]];
  for (let c = 0; c < 3; c++) {
    const x = c * 58, nose = c === 2, tail = c === 0;
    ops.push(rect(x + 2, 0, 52, 2, 'r'), rect(x, 2, 56, 15, 'y'), rect(x, 14, 56, 3, 'Y'), rect(x, 11, 56, 2, 'o'), rect(x + 3, 17, 50, 2, 'k'));
    for (const wx of [6, 14, 40, 48]) ops.push(rect(x + wx, 19, 4, 2, 'k'));
    if (c < 2) ops.push(rect(x + 56, 5, 2, 11, 'k'));
    ops.push(rect(x + 3, 4, 50, 6, 'W'));
    for (const hx of heads[c]) ops.push(oval(x + hx, 5, 3, 3, 's'), rect(x + hx - 1, 8, 5, 2, 's'));
    for (const dx of [13, 36]) {
      if (doorsOpen) ops.push(rect(x + dx, 3, 8, 14, 'W'), rect(x + dx - 3, 3, 3, 14, 'Y'), rect(x + dx + 8, 3, 3, 14, 'Y'), rect(x + dx + 3, 6, 3, 3, 's'), rect(x + dx + 2, 9, 5, 8, 's'));
      else ops.push(rect(x + dx, 3, 1, 14, 'Y'), rect(x + dx + 4, 3, 1, 14, 'Y'), rect(x + dx + 8, 3, 1, 14, 'Y'));
    }
    if (nose) ops.push({ op: 'clear', x: x + 54, y: 0, w: 4, h: 3 }, { op: 'clear', x: x + 55, y: 3, w: 3, h: 2 }, rect(x + 50, 4, 5, 6, 'W'), rect(x + 54, 13, 2, 2, 'l'));
    if (tail) ops.push({ op: 'clear', x: 0, y: 0, w: 2, h: 3 }, { op: 'clear', x: 0, y: 3, w: 1, h: 2 }, rect(0, 13, 2, 2, 'o'));
  }
  return ops;
}
function trees() {
  const h = 26, w = 480, rnd = random(41), ops = [rect(0, h - 4, w, 4, 'g')];
  for (let x = 6; x < w - 26; x += 30 + Math.floor(rnd() * 34)) {
    if (rnd() > 0.45) {
      const s = 12 + Math.floor(rnd() * 7);
      ops.push(rect(x + s / 2 - 1, h - 9, 2, 6, 'g'), oval(x, h - 7 - s, s + 4, s, 't'), oval(x + 2, h - 6 - s, s - 3, Math.floor(s / 2), 'T'));
    } else {
      ops.push(line(x + 8, h - 4, x + 9, h - 18, 't'), line(x + 9, h - 4, x + 10, h - 18, 't'));
      for (const [dx, dy] of [[-8, 1], [-6, -5], [8, 1], [6, -5], [-3, 5], [4, 5]]) ops.push(line(x + 9, h - 18, x + 9 + dx, h - 18 + dy, 't'), line(x + 9, h - 17, x + 9 + dx, h - 17 + dy, 'T'));
    }
  }
  return ops;
}
const clouds = () => [
  oval(12, 8, 22, 8, 'c'), oval(20, 3, 16, 11, 'c'), rect(10, 12, 38, 4, 'c'), rect(14, 15, 30, 1, 'C'),
  rect(150, 5, 30, 3, 'c'), oval(158, 0, 14, 7, 'c'), rect(154, 8, 20, 1, 'C'),
  oval(268, 9, 18, 9, 'c'), oval(278, 5, 20, 12, 'c'), rect(262, 14, 48, 4, 'c'), rect(268, 18, 34, 1, 'C'),
];

for (const [time, colors] of Object.entries(timesA)) {
  const { lit, ...p } = colors;
  save(`a/far-${time}.png`, CITY, 84, p, farCity(lit));
  save(`a/near-${time}.png`, CITY, 44, p, nearCity(lit));
  save(`a/viaduct-${time}.png`, 64, 38, p, viaduct());
  save(`a/train-${time}.png`, 172, 21, p, [train(false), train(true)], 1);
  save(`a/trees-${time}.png`, 480, 26, p, trees());
  save(`a/clouds-${time}.png`, 360, 20, p, clouds());
}
save('a/sun.png', 18, 18, { a: A.yellow, b: mix(A.yellow, A.white, 0.45) }, [oval(0, 0, 18, 18, 'a'), oval(3, 3, 9, 9, 'b')]);
save('a/moon.png', 16, 16, { a: mix(A.sky, A.white, 0.7), b: mix(A.sky, A.white, 0.3) }, [oval(0, 0, 16, 16, 'a'), oval(4, 3, 4, 4, 'b'), oval(9, 8, 3, 3, 'b'), oval(5, 10, 2, 2, 'b')]);

/* ------------------------------------------------------------------ */
/* Mockup B: Kopitiam street. Coolors "Fresh Greens".                  */
/* ------------------------------------------------------------------ */
const B = { green: '#386641', leaf: '#6a994e', lime: '#a7c957', cream: '#f2e8cf', red: '#bc4749', black: '#000000' };
const dark = mix(B.green, B.black, 0.62);
const icon = { k: dark, g: B.green, l: B.leaf, a: B.lime, c: B.cream, C: mix(B.cream, B.leaf, 0.35), r: B.red, R: mix(B.red, B.black, 0.35) };

const icons = {
  tones: [rect(2, 3, 20, 18, 'k'), rect(3, 4, 18, 16, 'c'), rect(5, 7, 5, 2, 'r'), line(13, 9, 17, 5, 'r'), line(13, 10, 17, 6, 'r'), line(5, 13, 7, 17, 'g'), line(7, 17, 10, 13, 'g'), line(6, 13, 7, 16, 'g'), line(13, 13, 17, 17, 'g'), line(14, 13, 18, 17, 'g')],
  greetings: [oval(1, 2, 22, 16, 'k'), oval(2, 3, 20, 14, 'c'), rect(5, 16, 5, 3, 'k'), rect(5, 19, 2, 2, 'k'), rect(6, 15, 4, 2, 'c'), rect(7, 8, 2, 2, 'k'), rect(15, 8, 2, 2, 'k'), line(8, 12, 9, 13, 'r'), rect(10, 13, 5, 1, 'r'), line(15, 13, 16, 12, 'r')],
  numbers: [box(1, 3, 22, 18, 'R'), box(2, 4, 20, 16, 'r'), rect(3, 9, 18, 1, 'r'), ...[5, 10, 15, 20].flatMap((x) => [rect(x - 1, 5, 1, 15, 'k'), rect(x - 2, 6, 3, 2, 'g'), rect(x - 2, 11, 3, 2, 'l'), rect(x - 2, 14, 3, 2, 'l')]), rect(8, 17, 3, 2, 'l'), rect(18, 17, 3, 2, 'l')],
  family: [oval(3, 3, 7, 7, 'k'), oval(4, 4, 5, 5, 'c'), oval(14, 4, 7, 7, 'k'), oval(15, 5, 5, 5, 'c'), rect(2, 10, 9, 11, 'k'), rect(3, 11, 7, 10, 'g'), rect(13, 11, 9, 10, 'k'), rect(14, 12, 7, 9, 'r'), oval(9, 11, 6, 6, 'k'), oval(10, 12, 4, 4, 'c'), rect(8, 16, 8, 6, 'k'), rect(9, 17, 6, 5, 'a')],
  time: [oval(1, 1, 22, 22, 'k'), oval(2, 2, 20, 20, 'g'), oval(4, 4, 16, 16, 'c'), rect(11, 6, 2, 7, 'k'), line(12, 12, 16, 14, 'r'), line(12, 13, 16, 15, 'r'), rect(11, 5, 2, 1, 'g'), rect(18, 11, 1, 2, 'g'), rect(5, 11, 1, 2, 'g'), rect(11, 18, 2, 1, 'g')],
  verbs: [rect(4, 4, 7, 9, 'k'), rect(5, 5, 5, 8, 'r'), rect(4, 12, 15, 6, 'k'), rect(5, 12, 13, 4, 'r'), rect(3, 18, 18, 3, 'k'), rect(4, 18, 16, 1, 'c'), rect(9, 9, 3, 1, 'c'), rect(11, 11, 3, 1, 'c'), rect(18, 14, 3, 4, 'k'), rect(17, 14, 3, 3, 'c'), rect(0, 8, 3, 1, 'l'), rect(1, 12, 2, 1, 'l')],
  food: [line(14, 0, 9, 11, 'R'), line(18, 1, 11, 11, 'R'), oval(4, 6, 16, 8, 'k'), oval(5, 7, 14, 6, 'c'), line(7, 9, 10, 8, 'a'), line(12, 10, 16, 9, 'a'), oval(1, 6, 22, 16, 'k'), oval(2, 7, 20, 14, 'g'), { op: 'clear', x: 0, y: 5, w: 24, h: 6 }, line(14, 0, 11, 7, 'R'), line(18, 1, 14, 7, 'R'), oval(4, 6, 16, 8, 'c'), rect(6, 8, 4, 1, 'a'), rect(11, 7, 5, 1, 'a'), rect(8, 10, 8, 1, 'a'), rect(1, 11, 22, 2, 'k'), rect(3, 14, 18, 1, 'a'), rect(8, 21, 8, 2, 'k')],
  drinks: [oval(1, 17, 22, 6, 'k'), oval(2, 17, 20, 4, 'c'), rect(3, 5, 14, 13, 'k'), rect(4, 6, 12, 12, 'c'), rect(5, 18, 10, 1, 'k'), oval(15, 7, 7, 8, 'k'), oval(17, 9, 3, 4, 'C'), rect(4, 5, 12, 3, 'R'), rect(4, 5, 12, 1, 'k'), rect(6, 10, 2, 2, 'g'), rect(9, 12, 2, 2, 'g'), rect(12, 10, 2, 2, 'g'), rect(7, 13, 1, 2, 'l'), rect(12, 13, 1, 2, 'l'), rect(4, 16, 12, 1, 'g')],
  ordering: [rect(3, 1, 15, 22, 'k'), rect(4, 2, 13, 20, 'c'), rect(4, 2, 13, 3, 'r'), rect(6, 7, 9, 1, 'g'), rect(6, 10, 7, 1, 'g'), rect(6, 13, 9, 1, 'g'), rect(6, 17, 5, 2, 'l'), line(21, 7, 15, 19, 'k'), line(22, 8, 16, 20, 'k'), line(21, 8, 16, 18, 'a')],
  shops: [box(7, 1, 10, 9, 'k'), box(8, 2, 8, 8, 'l'), rect(2, 7, 20, 16, 'k'), rect(3, 8, 18, 14, 'g'), rect(3, 8, 3, 14, 'l'), rect(9, 12, 6, 6, 'c'), rect(11, 13, 2, 4, 'r')],
  places: [oval(3, 0, 18, 17, 'k'), oval(4, 1, 16, 15, 'r'), rect(7, 14, 10, 3, 'k'), rect(8, 13, 8, 3, 'r'), rect(9, 17, 6, 2, 'k'), rect(10, 16, 4, 2, 'r'), rect(11, 19, 2, 3, 'k'), oval(8, 5, 8, 7, 'c'), rect(6, 22, 12, 1, 'C')],
  directions: [rect(11, 1, 3, 22, 'k'), rect(12, 1, 1, 22, 'C'), rect(4, 3, 15, 7, 'k'), rect(5, 4, 14, 5, 'g'), rect(19, 4, 2, 5, 'k'), rect(19, 5, 1, 3, 'g'), rect(21, 6, 1, 1, 'k'), rect(6, 12, 14, 7, 'k'), rect(6, 13, 13, 5, 'c'), rect(4, 13, 2, 5, 'k'), rect(5, 14, 1, 3, 'c'), rect(3, 15, 1, 1, 'k'), rect(7, 6, 9, 1, 'c'), rect(8, 15, 9, 1, 'g')],
  likes: [oval(1, 3, 12, 12, 'k'), oval(11, 3, 12, 12, 'k'), oval(2, 4, 10, 10, 'r'), oval(12, 4, 10, 10, 'r'), ...Array.from({ length: 10 }, (_, i) => rect(2 + i, 11 + i, 20 - 2 * i, 1, 'k')), ...Array.from({ length: 9 }, (_, i) => rect(3 + i, 11 + i, 18 - 2 * i, 1, 'r')), rect(5, 6, 3, 2, 'c'), rect(4, 8, 2, 2, 'c')],
  clothes: [rect(6, 3, 12, 19, 'k'), rect(1, 4, 22, 8, 'k'), rect(2, 5, 20, 6, 'l'), rect(7, 4, 10, 17, 'l'), oval(8, 1, 8, 6, 'k'), oval(9, 1, 6, 5, 'c'), rect(7, 12, 10, 2, 'c'), rect(7, 16, 10, 2, 'c')],
  seasons: [oval(3, 2, 18, 18, 'k'), oval(4, 3, 16, 16, 'l'), rect(12, 3, 8, 16, 'a'), { op: 'clear', x: 19, y: 0, w: 5, h: 6 }, rect(11, 5, 2, 18, 'k'), line(12, 10, 16, 6, 'g'), line(12, 14, 17, 10, 'g'), line(11, 10, 7, 6, 'g'), line(11, 14, 6, 10, 'g')],
  sports: [oval(7, 15, 10, 8, 'k'), oval(8, 16, 8, 6, 'r'), ...Array.from({ length: 13 }, (_, i) => rect(3 + Math.floor(i / 2.4), 3 + i, 18 - 2 * Math.floor(i / 2.4), 1, 'c')), line(3, 2, 8, 15, 'k'), line(20, 2, 15, 15, 'k'), rect(4, 2, 16, 1, 'k'), line(8, 3, 10, 15, 'l'), line(15, 3, 13, 15, 'l'), rect(6, 9, 12, 1, 'l')],
  brands: [rect(3, 6, 18, 15, 'k'), rect(4, 7, 16, 13, 'r'), rect(6, 3, 12, 4, 'k'), rect(7, 4, 10, 4, 'r'), oval(10, 5, 4, 4, 'c'), rect(11, 10, 2, 9, 'c'), rect(8, 13, 8, 2, 'c'), rect(9, 16, 2, 2, 'c'), rect(13, 16, 2, 2, 'c'), rect(11, 0, 2, 5, 'k')],
  malaysia: [rect(4, 7, 6, 16, 'k'), rect(5, 8, 4, 15, 'C'), rect(14, 7, 6, 16, 'k'), rect(15, 8, 4, 15, 'C'), rect(6, 3, 2, 5, 'k'), rect(16, 3, 2, 5, 'k'), rect(6, 0, 1, 3, 'k'), rect(16, 0, 1, 3, 'k'), rect(10, 13, 4, 2, 'k'), ...[10, 13, 16, 19].flatMap((y) => [rect(5, y, 4, 1, 'g'), rect(15, y, 4, 1, 'g')]), rect(1, 22, 22, 2, 'g')],
};
for (const [name, ops] of Object.entries(icons)) save(`b/icon-${name}.png`, 24, 24, icon, ops);

// Icons that are not a topic: the five tabs, the test, and the controls
const extras = {
  check: [rect(3, 1, 18, 22, 'k'), rect(4, 2, 16, 20, 'c'), rect(8, 0, 8, 4, 'k'), rect(9, 1, 6, 2, 'r'), line(7, 13, 10, 16, 'g'), line(7, 12, 10, 15, 'g'), line(10, 16, 16, 8, 'g'), line(10, 15, 16, 7, 'g')],
  today: [rect(2, 9, 20, 14, 'k'), rect(3, 10, 18, 12, 'c'), rect(6, 13, 5, 9, 'k'), rect(7, 14, 3, 8, 'l'), rect(13, 13, 6, 5, 'k'), rect(14, 14, 4, 3, 'a'), rect(1, 3, 22, 7, 'k'), ...[0, 1, 2, 3, 4].map((i) => rect(2 + i * 4, 4, 4, 5, i % 2 ? 'c' : 'r'))],
  learn: [rect(1, 4, 22, 16, 'k'), rect(2, 5, 9, 13, 'c'), rect(13, 5, 9, 13, 'c'), rect(11, 6, 2, 14, 'l'), rect(4, 8, 5, 1, 'g'), rect(4, 11, 5, 1, 'g'), rect(4, 14, 3, 1, 'g'), rect(15, 8, 5, 5, 'r'), rect(15, 15, 5, 1, 'g')],
  review: [rect(7, 1, 15, 18, 'k'), rect(8, 2, 13, 16, 'l'), rect(2, 5, 15, 18, 'k'), rect(3, 6, 13, 16, 'c'), rect(6, 9, 7, 1, 'r'), rect(9, 8, 1, 10, 'r'), rect(6, 13, 7, 1, 'r')],
  watch: [line(8, 1, 11, 5, 'k'), line(16, 1, 13, 5, 'k'), rect(1, 5, 22, 16, 'k'), rect(2, 6, 20, 14, 'r'), rect(4, 8, 12, 10, 'k'), rect(5, 9, 10, 8, 'a'), rect(8, 10, 2, 6, 'g'), rect(10, 11, 1, 4, 'g'), rect(11, 12, 1, 2, 'g'), rect(18, 9, 2, 2, 'c'), rect(18, 13, 2, 2, 'c'), rect(4, 21, 3, 2, 'k'), rect(17, 21, 3, 2, 'k')],
  me: [oval(5, 1, 14, 14, 'k'), oval(6, 2, 12, 12, 'c'), rect(6, 2, 12, 4, 'k'), rect(9, 8, 2, 2, 'k'), rect(13, 8, 2, 2, 'k'), rect(10, 11, 4, 1, 'r'), rect(3, 15, 18, 8, 'k'), rect(4, 16, 16, 7, 'l'), rect(10, 15, 4, 3, 'c')],
  sound: [rect(2, 8, 6, 8, 'k'), rect(8, 5, 2, 14, 'k'), rect(10, 3, 2, 18, 'k'), rect(15, 9, 2, 6, 'k'), rect(19, 6, 2, 12, 'k')],
  close: Array.from({ length: 16 }, (_, i) => [rect(4 + i, 4 + i, 3, 1, 'r'), rect(17 - i, 4 + i, 3, 1, 'r')]).flat(),
  streak: [rect(10, 0, 4, 3, 'k'), oval(3, 3, 18, 16, 'k'), oval(4, 4, 16, 14, 'r'), rect(7, 5, 1, 12, 'R'), rect(12, 4, 1, 14, 'R'), rect(16, 5, 1, 12, 'R'), rect(8, 3, 8, 2, 'a'), rect(8, 17, 8, 2, 'a'), rect(11, 19, 2, 4, 'a')],
};
for (const [name, ops] of Object.entries(extras)) save(`b/icon-${name}.png`, 24, 24, icon, ops);

// The gate over the street marks a practice test
function gate() {
  const roof = (y, w, h) => {
    const x = 56 - w / 2;
    return [rect(x, y + 2, w, h, 'v'), rect(x - 2, y, 6, 4, 'v'), rect(x + w - 4, y, 6, 4, 'v'), rect(x + 2, y + 2, w - 4, 1, 'V'), ...Array.from({ length: Math.floor(w / 5) - 1 }, (_, i) => rect(x + 4 + i * 5, y + 4, 2, h - 2, 'V')), rect(x + 3, y + 2 + h, w - 6, 2, 'a')];
  };
  const lantern = (x) => [rect(x + 4, 80, 1, 4, 'k'), oval(x, 84, 10, 10, 'k'), oval(x + 1, 85, 8, 8, 'L'), rect(x + 3, 94, 4, 1, 'a'), rect(x + 4, 95, 1, 4, 'a')];
  return [
    ...[10, 92].flatMap((x) => [rect(x, 34, 10, 98, 'k'), rect(x + 1, 34, 8, 98, 'p'), rect(x + 6, 34, 3, 98, 'P'), rect(x - 2, 124, 14, 8, 'k'), rect(x - 1, 125, 12, 7, 'w')]),
    rect(10, 38, 92, 18, 'p'), rect(10, 38, 92, 2, 'a'), rect(10, 54, 92, 2, 'a'), ...Array.from({ length: 7 }, (_, i) => rect(24 + i * 10, 42, 6, 9, i % 2 ? 'v' : 'P')),
    rect(36, 12, 6, 14, 'p'), rect(70, 12, 6, 14, 'p'), rect(42, 14, 28, 12, 'P'),
    ...roof(24, 106, 10), ...roof(2, 60, 8),
    rect(3, 60, 106, 20, 'k'), rect(4, 61, 104, 18, 'b'), box(6, 63, 100, 14, 'B'),
    ...lantern(24), ...lantern(78),
  ];
}
// Shophouses. Each shop has its own wall, shutter and awning colours.
const walls = [B.cream, mix(B.cream, B.lime, 0.4), mix(B.cream, B.red, 0.22), mix(B.cream, B.leaf, 0.35), mix(B.cream, B.green, 0.22)];
const trims = [B.green, B.red, B.leaf];
function shop(i, name, open) {
  const ops = [];
  // Upper floor
  ops.push(rect(2, 8, 108, 56, 'w'), rect(104, 8, 6, 56, 'W'), rect(0, 4, 112, 5, 'v'), rect(0, 9, 112, 1, 'W'));
  for (let x = 2; x < 110; x += 6) ops.push(rect(x, 10, 3, 2, 'W'));
  if (i % 3 === 0) ops.push(rect(38, 0, 36, 5, 'v'), rect(42, 1, 28, 3, 'w'));
  if (i % 3 === 1) ops.push(oval(40, -8, 32, 18, 'v'), oval(44, -4, 24, 12, 'w'), rect(0, 4, 112, 5, 'v'));
  const count = i % 2 ? 2 : 3, gap = 108 / count;
  for (let k = 0; k < count; k++) {
    const x = Math.round(2 + gap * k + gap / 2 - 11);
    if (i % 3 !== 2) ops.push(oval(x, 14, 22, 18, 'W'), oval(x + 2, 16, 18, 14, 'i'));
    ops.push(rect(x, 22, 22, 32, 'W'), rect(x + 1, 23, 20, 30, 's'), rect(x + 11, 23, 1, 30, 'S'));
    for (let y = 25; y < 51; y += 3) ops.push(rect(x + 3, y, 7, 1, 'S'), rect(x + 13, y, 7, 1, 'S'));
    ops.push(rect(x - 2, 54, 26, 2, 'v'));
    if ((k + i) % 3 === 1) ops.push(rect(x + 2, 23, 18, 30, 'i'), rect(x - 3, 23, 5, 30, 's'), rect(x + 20, 23, 5, 30, 's'), rect(x + 2, 44, 18, 1, 'v'), rect(x + 6, 45, 1, 8, 'v'), rect(x + 11, 45, 1, 8, 'v'), rect(x + 16, 45, 1, 8, 'v'));
  }
  // Signboard. The page writes the name on it.
  ops.push(rect(3, 60, 106, 20, 'k'), rect(4, 61, 104, 18, 'b'), box(6, 63, 100, 14, 'B'));
  // Ground floor
  ops.push(rect(2, 80, 108, 52, 'd'), rect(2, 80, 8, 52, 'w'), rect(102, 80, 8, 52, 'W'), rect(2, 126, 8, 6, 'v'), rect(102, 126, 8, 6, 'v'));
  if (open) {
    ops.push(rect(10, 80, 92, 46, 'i'), rect(10, 98, 92, 1, 'I'), rect(12, 99, 88, 1, 'v'));
    for (let x = 14; x < 98; x += 7) ops.push(rect(x, 94 + (x % 2), 4, 4, x % 3 ? 'a' : 'r'), rect(x + 1, 93, 2, 1, 'k'));
    ops.push(rect(16, 116, 80, 3, 'c'), rect(18, 119, 76, 11, 'g'), rect(18, 119, 76, 1, 'k'));
    for (let x = 20; x < 92; x += 8) ops.push(rect(x, 121, 4, 4, 'l'), rect(x + 4, 125, 4, 4, 'l'));
    ops.push(...icons[name].map((op) => ({ ...op, x: (op.x ?? 0) + 44, y: (op.y ?? 0) + 95, ...(op.op === 'line' && { x2: op.x2 + 44, y2: op.y2 + 95 }), ...(op.op === 'clear' && { op: 'rect', color: 'i' }) })));
    // Plastic stools
    for (const x of [12, 88]) ops.push(rect(x, 122, 12, 2, 'r'), rect(x + 1, 124, 2, 8, 'R'), rect(x + 9, 124, 2, 8, 'R'));
  } else {
    ops.push(rect(10, 90, 92, 42, 'h'));
    for (let y = 92; y < 131; y += 4) ops.push(rect(10, y, 92, 1, 'H'));
    ops.push(rect(52, 122, 8, 4, 'k'), rect(55, 123, 2, 2, 'a'));
  }
  // Awning
  for (let x = 0; x < 112; x += 8) ops.push(rect(x, 80, 8, 10, (x / 8) % 2 ? 'c' : 'v'), rect(x + 1, 90, 6, 2, (x / 8) % 2 ? 'c' : 'v'));
  ops.push(rect(0, 80, 112, 1, 'k'));
  return ops;
}
const names = Object.keys(icons);
for (const time of ['day', 'night']) {
  const night = time === 'night';
  const shadeOf = (c, t = 0.55) => (night ? mix(c, dark, t) : c);
  names.forEach((name, i) => {
    const wall = walls[i % walls.length], trim = trims[(i + 1) % trims.length];
    const p = {
      ...icon,
      w: shadeOf(wall), W: shadeOf(mix(wall, B.green, 0.3)), v: shadeOf(trim, 0.4), s: shadeOf(trims[i % trims.length], 0.45), S: shadeOf(mix(trims[i % trims.length], B.black, 0.3), 0.45),
      b: i % 4 === 3 ? B.red : B.green, B: B.cream, d: dark,
      i: night ? mix(B.cream, B.lime, 0.35) : mix(B.green, B.black, 0.35), I: night ? mix(B.cream, B.leaf, 0.4) : mix(B.green, B.black, 0.15),
      h: shadeOf(mix(B.cream, B.green, 0.42), 0.5), H: shadeOf(mix(B.cream, B.green, 0.62), 0.5),
    };
    // Icons keep their own cream (c), so the awning stays cream too.
    save(`b/shop-${name}-open-${time}.png`, 112, 132, p, shop(i, name, true));
    save(`b/shop-${name}-shut-${time}.png`, 112, 132, p, shop(i, name, false));
  });
  save(`b/gate-${time}.png`, 112, 132, {
    k: dark, p: shadeOf(B.red, 0.4), P: shadeOf(mix(B.red, B.black, 0.3), 0.4), v: shadeOf(B.green, 0.4), V: shadeOf(B.leaf, 0.4), a: shadeOf(B.lime, 0.2), w: shadeOf(B.cream), L: night ? mix(B.red, B.cream, 0.4) : B.red, b: B.red, B: B.cream,
  }, gate());
  // Floor tiles of the five-foot way, kerb and road
  const road = { a: shadeOf(B.cream), b: shadeOf(B.leaf), c: shadeOf(mix(B.cream, B.green, 0.35)), r: shadeOf(mix(B.green, B.cream, 0.3), 0.6), R: shadeOf(mix(B.green, B.cream, 0.22), 0.6), l: shadeOf(B.cream, 0.3) };
  save(`b/road-${time}.png`, 64, 40, road, [
    ...Array.from({ length: 16 }, (_, i) => rect((i % 8) * 8, i < 8 ? 0 : 4, 8, 4, (i + (i < 8 ? 0 : 1)) % 2 ? 'a' : 'b')),
    rect(0, 8, 64, 3, 'c'), rect(0, 11, 64, 29, 'r'), rect(0, 11, 64, 1, 'R'), rect(8, 25, 32, 2, 'l'),
  ]);
  // Hills and city behind the shops
  const rnd = random(11), hills = [];
  for (let x = -30; x < 480; x += 44) hills.push(oval(x, 26 + Math.floor(rnd() * 12), 96, 80, 'h'));
  for (let x = -10; x < 480; x += 36) hills.push(oval(x, 44 + Math.floor(rnd() * 10), 66, 50, 'H'));
  hills.unshift(rect(300, 12, 7, 60, 't'), rect(311, 12, 7, 60, 't'), rect(302, 5, 3, 8, 't'), rect(313, 5, 3, 8, 't'), rect(303, 0, 1, 6, 't'), rect(314, 0, 1, 6, 't'), rect(307, 34, 4, 2, 't'));
  save(`b/hills-${time}.png`, 480, 70, { h: shadeOf(mix(B.lime, B.cream, 0.45), 0.72), H: shadeOf(mix(B.leaf, B.cream, 0.25), 0.78), t: shadeOf(mix(B.leaf, B.cream, 0.6), 0.6) }, hills);
}

// Sitting cat, tail moves over four frames
const catBody = [
  '....k.....k.....',
  '...kck...kck....',
  '...kcckkkcck....',
  '...kcccccccck...',
  '...kckccckcck...',
  '...kccrccccck...',
  '....kccccckk....',
  '...kccccccck....',
  '..kCccccccCck...',
  '..kCccccccCck...',
  '..kCccccccccck..',
  '..kccccccccCck..',
  '..kcckcckcccck..',
  '..kkkkkkkkkkkk..',
];
const tails = [
  [line(14, 12, 18, 12, 'k'), line(18, 11, 19, 8, 'k')],
  [line(14, 12, 18, 12, 'k'), line(18, 11, 18, 7, 'k'), line(18, 7, 17, 6, 'k')],
  [line(14, 12, 19, 12, 'k'), line(19, 11, 21, 10, 'k')],
  [line(14, 12, 18, 12, 'k'), line(18, 11, 19, 8, 'k')],
];
save('b/cat.png', 24, 14, icon, tails.map((t) => [grid(0, 0, catBody), ...t]));

// Steam above an open shop
const puff = (y, x, w, c) => oval(x, y, w, Math.max(2, w - 1), c);
save('b/steam.png', 14, 22, { c: B.cream, C: mix(B.cream, B.lime, 0.4) }, Array.from({ length: 6 }, (_, i) =>
  [0, 1, 2].flatMap((k) => {
    const t = ((i + k * 2) % 6) / 6, y = Math.round(18 - t * 17), w = Math.round(2 + t * 4);
    return t > 0.84 ? [] : [puff(y, 6 + Math.round(Math.sin(t * 6 + k) * 2), w, t > 0.5 ? 'C' : 'c')];
  })));

// Motorbike with a delivery box, wheels turn over two frames
const bike = (n) => [
  oval(2, 15, 11, 11, 'k'), oval(4, 17, 7, 7, 'C'), oval(29, 15, 11, 11, 'k'), oval(31, 17, 7, 7, 'C'),
  ...(n ? [line(7, 17, 7, 23, 'k'), line(34, 17, 34, 23, 'k')] : [line(4, 20, 10, 20, 'k'), line(31, 20, 37, 20, 'k')]),
  rect(8, 14, 20, 4, 'g'), rect(6, 12, 12, 3, 'k'), line(28, 18, 33, 8, 'k'), line(29, 18, 34, 8, 'k'), rect(28, 10, 4, 7, 'l'), rect(32, 7, 5, 2, 'k'), rect(36, 11, 2, 3, 'a'),
  rect(0, 3, 11, 10, 'k'), rect(1, 4, 9, 8, 'r'), rect(3, 7, 5, 2, 'c'),
  rect(14, 5, 8, 9, 'c'), rect(21, 7, 10, 2, 'c'), rect(17, 12, 9, 3, 'k'), rect(23, 14, 3, 6, 'k'), oval(15, -2, 9, 9, 'k'), oval(16, -1, 7, 7, 'r'), rect(20, 2, 4, 2, 'k'),
];
save('b/bike.png', 42, 26, icon, [bike(0), bike(1)]);

// Walking people: the Pixelbolt "hero" rig, recoloured with this palette
const tmp = mkdtempSync(join(tmpdir(), 'shangche-'));
execFileSync('node', [join(PIXELBOLT, 'bin/pixelbolt.js'), 'compile', '--preset', 'hero', '--out', join(tmp, 'hero.json')], { stdio: 'ignore' });
const hero = JSON.parse(readFileSync(join(tmp, 'hero.json'), 'utf8'));
const skin = { x: '#8a4b3c', y: '#c98a62', z: '#eec59c' };
const looks = {
  one: { i: B.green, j: B.leaf, l: B.leaf, m: B.lime, r: '#8a3436', s: B.red, t: B.red, p: dark, q: mix(dark, B.green, 0.5), o: B.green },
  two: { i: '#8a3436', j: B.red, l: B.red, m: mix(B.red, B.cream, 0.4), r: B.leaf, s: B.lime, t: B.lime, p: mix(B.cream, B.green, 0.6), q: mix(B.cream, B.green, 0.4), o: mix(B.cream, B.green, 0.25), d: dark, e: dark, f: mix(dark, B.cream, 0.15) },
};
for (const [look, colors] of Object.entries(looks)) {
  const recipe = structuredClone(hero);
  Object.assign(recipe.palette, skin, { k: dark }, colors);
  const all = renderProject(recipe), wanted = hero.animations.walk.frames;
  const strip = new Uint8ClampedArray(hero.width * wanted.length * hero.height * 4);
  wanted.forEach((frameName, i) => {
    const frame = all.frames.find((f) => f.name === frameName);
    for (let y = 0; y < hero.height; y++) strip.set(frame.data.subarray(y * hero.width * 4, (y + 1) * hero.width * 4), (y * hero.width * wanted.length + i * hero.width) * 4);
  });
  const png = encodePNG(strip, hero.width * wanted.length, hero.height);
  writeFileSync(join(OUT, `b/walk-${look}.png`), png);
  files.push([`b/walk-${look}.png`, `${hero.width * wanted.length}x${hero.height}`, png.length]);
}

const total = files.reduce((sum, f) => sum + f[2], 0);
console.log(`${files.length} files, ${(total / 1024).toFixed(0)} KB`);
