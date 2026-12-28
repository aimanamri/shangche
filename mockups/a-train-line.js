import { topics, words, slang, progress } from './shared/data.js';
import { $, el, hanzi, meaning, onChange, langSwitch, themeSwitch, segmented, wordCard, reviewDeck, pauseWhenHidden, isWeekend, reducedMotion } from './shared/core.js';

const SVG = 'http://www.w3.org/2000/svg';
function icon(name) {
  const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `shared/signs.svg#${name}`);
  svg.append(use);
  return svg;
}
const icons = { close: () => icon('close'), sound: () => icon('sound') };
const openCard = wordCard($('dialog.card'), icons);
const scene = $('.scene'), station = $('.station'), here = topics.findIndex((t) => t.id === 'drinks');
let current = here;

/* ---- Station sign ---- */
function drawStation(moved) {
  const topic = topics[current], before = topics[current - 1], after = topics[current + 1];
  const neighbour = (t, text) => el('button', { type: 'button', disabled: !t, 'aria-label': t && `${text}: ${t.en}`, onclick: () => go(topics.indexOf(t)) }, t ? meaning(t) : null);
  const title = el('h1', { id: 'station-name' }, hanzi(topic.zh));
  const count = topic.done === topic.total ? 'Complete' : topic.check ? 'Not started' : `${topic.done} of ${topic.total} words learnt`;
  const action = topic.check ? 'Start the test' : topic.done === topic.total ? 'Practise again' : topic.done ? 'Continue the lesson' : 'Start the lesson';
  station.replaceChildren(
    el('div', { class: 'station-main' }, title, el('div', {}, meaning(topic, 'p'), el('p', { class: 'count', text: count }))),
    el('div', { class: 'platform' }, neighbour(before, 'Previous station'), el('span', { class: 'dot' }), neighbour(after, 'Next station')),
    el('button', { type: 'button', class: 'start', onclick: () => (topic.id === 'drinks' ? openCard(words[0]) : $('.words').scrollIntoView({ behavior: 'smooth', block: 'center' })), text: action }));
  if (moved) {
    station.classList.remove('flip');
    void station.offsetWidth;
    station.classList.add('flip');
  }
}
function go(index) {
  if (index < 0 || index >= topics.length) return;
  current = index;
  drawStation(true); drawWords(); drawStations();
  // A new train arrives at the chosen station
  const train = $('.train');
  train.style.animation = 'none';
  void train.offsetWidth;
  train.style.animation = '';
  scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

/* ---- Today ---- */
function drawToday() {
  const weekend = isWeekend(), goal = weekend ? progress.weekendGoal : progress.weekdayGoal, part = Math.min(100, (progress.minutes / goal) * 100);
  const fill = el('span'), marker = el('i');
  fill.style.width = `${part}%`; marker.style.left = `${part}%`;
  $('.today').replaceChildren(
    el('div', { class: 'goal-row' }, el('h2', { id: 'today-title', text: weekend ? 'Weekend goal' : 'Weekday goal' }), el('p', { text: `${progress.minutes} of ${goal} min` })),
    el('div', { class: 'goal', role: 'img', 'aria-label': `${progress.minutes} of ${goal} minutes complete` }, fill, marker),
    el('div', { class: 'due' }, el('p', { text: `${progress.due} cards to review` }), el('button', { type: 'button', class: 'secondary', onclick: () => show('review'), text: 'Review now' })));
  $('.streak').replaceChildren(icon('flame'), el('span', { text: `${progress.streak} days` }));
}

/* ---- Words ---- */
function drawWords() {
  const topic = topics[current], title = el('h2', { id: 'words-title', text: 'At this station' });
  $('.words').replaceChildren(title, topic.id === 'drinks'
    ? el('ul', {}, ...words.map((w) => el('li', {}, el('button', { type: 'button', class: `word ${w.phrase ? 'phrase' : ''}`, onclick: () => openCard(w) }, hanzi(w.zh), meaning(w)))))
    : el('p', { class: 'empty', text: 'This mockup has words for the Drinks station only. The full app has words for each station.' }));
}

/* ---- Line map ---- */
const list = $('.stations');
function drawStations() {
  list.replaceChildren(...topics.map((t, i) => {
    const complete = t.done === t.total, kind = i === here ? 'here' : complete ? 'complete' : 'todo';
    const status = complete ? el('span', { class: 'state' }, icon('done'), el('span', { class: 'sr', text: 'Complete' })) : el('span', { class: 'state', text: t.check ? '' : `${t.done}/${t.total}` });
    return el('li', {}, el('button', { type: 'button', class: `stop ${kind} ${t.check ? 'check' : ''}`, 'aria-current': i === current && 'true', onclick: () => go(i) },
      el('span', { class: 'dot' }), el('span', { class: 'sign' }, icon(t.check ? 'check' : t.id)), el('span', { class: 'names' }, hanzi(t.zh), meaning(t)), status));
  }));
  layoutMap();
}
function layoutMap() {
  const map = $('.map'), width = map.clientWidth, cols = innerWidth < 700 ? 1 : width > 1050 ? 7 : width > 760 ? 5 : 4;
  map.style.setProperty('--cols', cols);
  [...list.children].forEach((li, i) => {
    const row = Math.floor(i / cols), col = i % cols;
    li.style.gridRow = row + 1;
    li.style.gridColumn = cols === 1 ? 1 : (row % 2 ? cols - col : col + 1);
  });
  // The track goes through the centre of each station dot. It turns outside the last column.
  const box = map.getBoundingClientRect();
  const points = [...list.querySelectorAll('.dot')].map((d) => { const r = d.getBoundingClientRect(); return [r.x + r.width / 2 - box.x, r.y + r.height / 2 - box.y]; });
  const path = (last) => points.slice(0, last + 1).reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    if (cols === 1 || Math.abs(y - py) < 4) return `${d}L${x} ${y}`;
    const side = px > width / 2 ? 1 : -1, r = Math.min(26, (y - py) / 2), edge = px + side * (width / cols / 2 + 6);
    return `${d}L${edge - side * r} ${py}Q${edge} ${py} ${edge} ${py + r}L${edge} ${y - r}Q${edge} ${y} ${edge - side * r} ${y}L${x} ${y}`;
  }, '');
  $('.track-all').setAttribute('d', path(points.length - 1));
  $('.track-done').setAttribute('d', path(here));
}
new ResizeObserver(layoutMap).observe($('.map'));

/* ---- Slang ---- */
function drawSlang() {
  $('.slang').replaceChildren(el('h2', { id: 'slang-title', text: 'Heard in Malaysia and Singapore' }), el('div', { class: 'row' }, hanzi(slang.zh), meaning(slang)), el('p', { text: slang.note }));
}

/* ---- Tabs and screens ---- */
const tabs = [['today', 'Today'], ['learn', 'Learn'], ['review', 'Review'], ['watch', 'Watch'], ['me', 'Me']];
let screen = 'today';
function drawTabs() {
  $('.tabs').replaceChildren(...tabs.map(([id, text]) => el('button', { type: 'button', 'aria-current': screen === id && 'page', onclick: () => show(id) }, icon(id), el('span', { text }))));
}
function show(id) {
  screen = id;
  $('#screen-review').hidden = id !== 'review';
  $('#screen-today').hidden = id === 'review';
  drawTabs();
  if (id === 'learn') $('.line').scrollIntoView({ behavior: 'smooth' });
  else if (id === 'watch' || id === 'me') $('.mock').scrollIntoView({ behavior: 'smooth' });
  else scrollTo(0, 0);
}

/* ---- Movement: the city follows the pointer and the scroll position ---- */
let target = 0, shift = 0, frame = 0;
function follow() {
  shift += (target - shift) * 0.12;
  scene.style.setProperty('--shift', shift.toFixed(3));
  frame = Math.abs(target - shift) > 0.004 ? requestAnimationFrame(follow) : 0;
}
if (!reducedMotion()) {
  const aim = (value) => { target = value; frame ||= requestAnimationFrame(follow); };
  scene.addEventListener('pointermove', (e) => aim(1 - (2 * e.clientX) / innerWidth));
  scene.addEventListener('pointerleave', () => aim(0));
  addEventListener('scroll', () => { if (scrollY < 400) aim(scrollY / 200); }, { passive: true });
}
pauseWhenHidden(scene);

function draw() { drawStation(); drawToday(); drawWords(); drawStations(); drawSlang(); }
draw(); drawTabs();
onChange(draw);
reviewDeck($('.review'), icons, progress.due);
$('.words').after(el('div', { class: 'lang-row' }, langSwitch()));
$('.mock-row').append(themeSwitch(), segmented('Sky', 'sky', [['now', 'Now'], ['day', 'Day'], ['dusk', 'Evening'], ['night', 'Night']]));
document.fonts?.ready.then(layoutMap);
