// Behaviour that both mockups share: meaning language, theme, sky time, audio, word card, review deck.
import { words } from './data.js';

/**
 * One character with its Pinyin.
 * @typedef {[string, string]} Syllable
 */
/**
 * Makes the button icons, because each mockup draws them in its own style.
 * @typedef {{ close: () => Node, sound: () => Node }} IconSet
 */

/**
 * Finds the first match, or null.
 * @param {string} selector
 * @param {ParentNode} [root]
 * @returns {HTMLElement | null}
 */
export const $ = (selector, root = document) => root.querySelector(selector);
/**
 * Builds an element without HTML strings, so text from data can never run as code.
 * @param {string} tag
 * @param {Record<string, any>} [props] `class`, `text`, `on…` listeners; all other keys become attributes.
 * @param {...(Node | string | null | undefined)} children
 * @returns {HTMLElement}
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

/**
 * Joins the characters without Pinyin, for speech and labels.
 * @param {Syllable[]} zh
 * @returns {string}
 */
export const plain = (zh) => zh.map(([c]) => c).join('');
/**
 * Shows Pinyin above each character, like furigana. The zh-Hans mark stops Japanese character shapes.
 * @param {Syllable[]} zh
 * @param {string} [tag]
 * @returns {HTMLElement}
 */
export function hanzi(zh, tag = 'span') {
  const node = el(tag, { class: 'zh', lang: 'zh-Hans' });
  for (const [c, py] of zh) node.append(el('ruby', {}, c, el('rt', { text: py })));
  return node;
}

const listeners = new Set();
/**
 * Settings of the mockup. They last until the browser tab closes.
 * @type {{ lang: 'en' | 'ms' | 'ja', theme: 'auto' | 'light' | 'dark', sky: 'now' | 'day' | 'dusk' | 'night', pinyin: boolean }}
 */
export const state = { lang: 'en', theme: 'auto', sky: 'now', pinyin: true };
try { Object.assign(state, JSON.parse(sessionStorage.getItem('shangche.mock') ?? '{}')); } catch { /* start with the defaults */ }
/**
 * Runs a function after each change of a setting.
 * @param {(current: typeof state) => void} fn
 */
export const onChange = (fn) => listeners.add(fn);
/**
 * Saves new settings and draws the page again.
 * @param {Partial<typeof state>} patch
 */
export function set(patch) {
  Object.assign(state, patch);
  try { sessionStorage.setItem('shangche.mock', JSON.stringify(state)); } catch { /* private mode */ }
  apply();
  for (const fn of listeners) fn(state);
}
const langTag = { en: 'en', ms: 'ms', ja: 'ja' };
/**
 * Shows only the chosen language, so the learner sees one meaning at a time.
 * @param {{ en: string, ms: string, ja: string }} item
 * @param {string} [tag]
 * @param {string} [cls]
 * @returns {HTMLElement}
 */
export function meaning(item, tag = 'span', cls = 'meaning') {
  return el(tag, { class: cls, lang: langTag[state.lang], text: item[state.lang] });
}
const systemDark = matchMedia('(prefers-color-scheme: dark)');
/**
 * True when the page must use dark colours, from the setting or from the device.
 * @returns {boolean}
 */
export const isDark = () => (state.theme === 'auto' ? systemDark.matches : state.theme === 'dark');
/**
 * Picks the sky from the local clock. The hours fit sunrise and sunset in Malaysia.
 * @param {Date} [date]
 * @returns {'day' | 'dusk' | 'night'}
 */
export function skyTime(date = new Date()) {
  if (state.sky !== 'now') return state.sky;
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 7 && h < 18) return 'day';
  if ((h >= 18 && h < 19.75) || (h >= 6 && h < 7)) return 'dusk';
  return 'night';
}
function apply() {
  const root = document.documentElement;
  root.dataset.theme = isDark() ? 'dark' : 'light';
  root.dataset.sky = skyTime();
  root.dataset.pinyin = state.pinyin ? 'on' : 'off';
}
apply();
systemDark.addEventListener('change', () => set({}));
setInterval(apply, 60_000);

/**
 * A group of buttons where one is active. It keeps the keyboard focus after a change.
 * @param {string} label Name for screen readers.
 * @param {keyof typeof state} key Setting that the buttons change.
 * @param {[string, string, string?][]} options Value, text, and the language of the text.
 * @returns {HTMLElement}
 */
export function segmented(label, key, options) {
  const group = el('div', { class: 'segmented', role: 'group', 'aria-label': label });
  const draw = () => group.replaceChildren(...options.map(([value, text, lang]) =>
    el('button', { type: 'button', lang, 'aria-pressed': String(state[key] === value), onclick: () => set({ [key]: value }), text })));
  draw();
  onChange(() => {
    const index = [...group.children].indexOf(document.activeElement);
    draw();
    if (index >= 0) group.children[index].focus();
  });
  return group;
}
/**
 * Switch for English, Malay and Japanese meanings.
 * @returns {HTMLElement}
 */
export const langSwitch = () => segmented('Meaning language', 'lang', [['en', 'English', 'en'], ['ms', 'Melayu', 'ms'], ['ja', '日本語', 'ja']]);
/**
 * Switch for the device, light and dark themes.
 * @returns {HTMLElement}
 */
export const themeSwitch = () => segmented('Theme', 'theme', [['auto', 'Device'], ['light', 'Light'], ['dark', 'Dark']]);

let player;
/**
 * Plays the recorded file. The device voice is only a fallback, because iOS can read Mandarin with a Cantonese voice.
 * @param {{ zh: Syllable[], audio?: string }} word
 * @param {HTMLElement} [button] Gets the class `playing` while the sound plays.
 */
export function play(word, button) {
  const mark = (on) => button?.classList.toggle('playing', on);
  player?.pause();
  if (word.audio) {
    player = new Audio(new URL(`./audio/${word.audio}.mp3`, import.meta.url));
    mark(true);
    player.addEventListener('ended', () => mark(false));
    player.addEventListener('pause', () => mark(false));
    player.play().catch(() => mark(false));
  } else if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(plain(word.zh));
    speech.lang = 'zh-CN';
    speech.rate = 0.85;
    mark(true);
    speech.onend = speech.onerror = () => mark(false);
    speechSynthesis.speak(speech);
  }
}

/* Stroke order with Hanzi Writer. The data is a local file. */
let strokes;
const strokeData = () => (strokes ??= fetch(new URL('./strokes.json', import.meta.url)).then((r) => r.json()));
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/**
 * True when the device asks for less movement.
 * @returns {boolean}
 */
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Fills a dialog with the word card: meaning, sound, stroke order and tracing.
 * @param {HTMLDialogElement} dialog
 * @param {IconSet} icons
 * @returns {(word: object) => void} Opens the card for one word.
 */
export function wordCard(dialog, icons) {
  let writer = null, word = null, index = 0;
  const pad = el('div', { class: 'pad' });
  const help = el('p', { class: 'pad-help', 'aria-live': 'polite' });
  const picker = el('div', { class: 'char-picker', role: 'group', 'aria-label': 'Character' });
  const head = el('div', { class: 'card-head' });
  const note = el('p', { class: 'bridge' });
  const tag = el('p', { class: 'tag' });
  const listen = el('button', { type: 'button', class: 'listen', onclick: () => play(word, listen) });
  const again = el('button', { type: 'button', class: 'quiet', text: 'Show strokes', onclick: () => animate() });
  const trace = el('button', { type: 'button', class: 'quiet', text: 'Write it', onclick: () => quiz() });
  const close = el('button', { type: 'button', class: 'close', 'aria-label': 'Close', onclick: () => dialog.close() });
  close.append(icons.close());

  function animate() {
    help.textContent = 'Watch the stroke order.';
    writer?.cancelQuiz();
    writer?.hideCharacter({ duration: 0 });
    writer?.animateCharacter({ onComplete: ({ canceled }) => { if (!canceled) help.textContent = 'Now try to write it.'; } });
  }
  function quiz() {
    help.textContent = 'Draw each stroke with your finger or mouse.';
    writer?.quiz({
      onMistake: () => { help.textContent = 'Not that one. A hint shows after three tries.'; },
      onCorrectStroke: (d) => { help.textContent = d.strokesRemaining ? `Correct. ${d.strokesRemaining} left.` : 'Correct.'; },
      onComplete: (d) => { help.textContent = d.totalMistakes ? `Done, with ${d.totalMistakes} wrong strokes.` : 'Done, with no mistakes.'; },
    });
  }
  async function showCharacter(i) {
    index = i;
    const chars = word.zh;
    picker.replaceChildren(...(chars.length > 1 ? chars.map(([c], n) => el('button', { type: 'button', lang: 'zh-Hans', 'aria-pressed': String(n === i), onclick: () => showCharacter(n), text: c })) : []));
    const data = await strokeData();
    pad.replaceChildren();
    const size = Math.min(220, pad.clientWidth || 220);
    writer = window.HanziWriter.create(pad, chars[i][0], {
      width: size, height: size, padding: 10,
      charDataLoader: (c) => data[c],
      strokeColor: css('--stroke'), outlineColor: css('--stroke-outline'), highlightColor: css('--stroke-hint'), drawingColor: css('--stroke'),
      strokeAnimationSpeed: 1.4, delayBetweenStrokes: 180, drawingWidth: 18, showCharacter: reducedMotion(),
    });
    if (reducedMotion()) help.textContent = 'Press “Show strokes” to watch the order.';
    else animate();
  }
  function draw() {
    if (!word) return;
    head.replaceChildren(hanzi(word.zh, 'h2'), meaning(word, 'p', 'card-meaning'));
    note.textContent = word.bridge;
    tag.textContent = word.phrase ? 'Phrase' : word.hsk ? `HSK ${word.hsk}` : 'Daily word, not in HSK 1 to 3';
    listen.replaceChildren(icons.sound(), el('span', { text: word.audio ? 'Listen' : 'Listen (device voice)' }));
  }
  dialog.append(
    close, head, langSwitch(), el('div', { class: 'card-actions' }, listen, tag),
    el('div', { class: 'writer' }, pad, el('div', { class: 'writer-side' }, picker, help, el('div', { class: 'writer-buttons' }, again, trace))),
    el('div', { class: 'note' }, el('h3', { text: 'Good to know' }), note),
  );
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  onChange(() => { draw(); if (dialog.open) showCharacter(index); });
  return (next) => { word = next; draw(); if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; showCharacter(0); };
}

/**
 * Flashcards: tap to turn, then rate the answer. The mockup does not plan the next review.
 * @param {HTMLElement} root
 * @param {IconSet} icons
 * @param {number} [count] Cards that are due today.
 */
export function reviewDeck(root, icons, count = 18) {
  const deck = words.filter((w) => !w.phrase);
  let n = 0, turned = false;
  function draw(focus) {
    const word = deck[n % deck.length];
    const card = el('button', { type: 'button', class: `flash ${turned ? 'turned' : ''}`, 'aria-label': turned ? undefined : `Show the answer for ${plain(word.zh)}`, onclick: () => { if (!turned) { turned = true; draw('.rate button'); play(word); } } },
      turned ? hanzi(word.zh) : el('span', { class: 'zh', lang: 'zh-Hans', text: plain(word.zh) }),
      turned ? meaning(word, 'span', 'flash-meaning') : el('span', { class: 'flash-help', text: 'Say it, then tap to check' }));
    const listen = el('button', { type: 'button', class: 'listen', onclick: () => play(word, listen) });
    listen.append(icons.sound(), el('span', { text: 'Listen' }));
    const rate = el('div', { class: 'rate', role: 'group', 'aria-label': 'How well did you know it?' }, ...['Again', 'Hard', 'Good', 'Easy'].map((text, i) =>
      el('button', { type: 'button', class: `rate-${i}`, disabled: !turned, onclick: () => { n += 1; turned = false; draw('.flash'); }, text })));
    root.replaceChildren(
      el('div', { class: 'review-head' }, el('h1', { text: 'Review' }), el('p', { text: `${Math.max(0, count - n)} cards left today` })),
      langSwitch(), card, el('div', { class: 'review-actions' }, listen), rate);
    if (focus) $(focus, root)?.focus({ preventScroll: true });
  }
  draw();
  onChange(() => draw());
}

/**
 * Stops the idle movement when the scene is not on the screen, to save battery.
 * @param {HTMLElement} scene
 */
export function pauseWhenHidden(scene) {
  new IntersectionObserver(([entry]) => scene.classList.toggle('paused', !entry.isIntersecting)).observe(scene);
}
/**
 * Weekend days are Saturday and Sunday, for the daily goal.
 * @param {Date} [date]
 * @returns {boolean}
 */
export const isWeekend = (date = new Date()) => [0, 6].includes(date.getDay());
