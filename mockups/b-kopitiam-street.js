import { topics, words, slang, progress } from './shared/data.js';
import { $, el, plain, hanzi, meaning, onChange, langSwitch, themeSwitch, segmented, wordCard, reviewDeck, pauseWhenHidden, isWeekend, reducedMotion } from './shared/core.js';

function pic(name) {
  const node = el('span', { class: 'pic', 'aria-hidden': 'true' });
  node.style.setProperty('--img', `url(art/b/icon-${name}.png)`);
  return node;
}
const icons = { close: () => pic('close'), sound: () => pic('sound') };
const openCard = wordCard($('dialog.card'), icons);
const scene = $('.scene'), street = $('.street'), row = $('.row'), here = topics.findIndex((t) => t.id === 'drinks');
let current = here;

/* ---- Street ---- */
function front(name, cls) {
  const node = el('span', { class: `front ${cls}` });
  node.style.setProperty('--day', `url(art/b/${name}-day.png)`);
  node.style.setProperty('--night', `url(art/b/${name}-night.png)`);
  return node;
}
const status = (t) => (t.done === t.total ? 'Complete' : t.check ? 'Not started' : `${t.done} of ${t.total}`);
const shops = topics.map((t, i) => {
  const art = t.check ? [front('gate', '')] : [front(`shop-${t.id}-open`, 'open'), front(`shop-${t.id}-shut`, 'shut')];
  const shop = el('button', { type: 'button', class: `shop ${t.done ? 'is-open' : ''}`, onclick: () => visit(i) },
    ...art, el('span', { class: 'name', lang: 'zh-Hans', text: plain(t.zh) }),
    t.id === 'food' || t.id === 'drinks' ? el('span', { class: 'steam' }) : null,
    el('span', { class: 'caption' }));
  return shop;
});
const cat = el('span', { class: 'cat' });
function person(look, from, far, time) {
  const node = el('span', { class: `walker ${look}` });
  for (const [key, value] of [['--from', from], ['--far', far], ['--time', `${time}s`]]) node.style.setProperty(key, value);
  return node;
}
row.append(...shops, person('one', 5, 5, 44), person('two', 7.5, 3, 34), person('one', 13, 5, 52), person('two', 0, 4, 40), cat, el('span', { class: 'bike' }));

function drawStreet() {
  shops.forEach((shop, i) => {
    const t = topics[i];
    $('.caption', shop).replaceChildren(el('span', { class: 'py', text: t.zh.map((s) => s[1]).join(' ') }), meaning(t), el('span', { class: 'sr', text: status(t) }));
    if (i === current) shop.setAttribute('aria-current', 'true'); else shop.removeAttribute('aria-current');
    shop.classList.toggle('is-open', t.done > 0 || i === current);
  });
  // The cat sits in front of the shop that you visit
  const shop = shops[current];
  cat.style.transform = `translate3d(${shop.offsetLeft + shop.offsetWidth * 0.14}px, 0, 0)`;
}
function centre(smooth) {
  const shop = shops[current];
  street.scrollTo({ left: shop.offsetLeft + shop.offsetWidth / 2 - street.clientWidth / 2, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
}
function visit(i) {
  current = Math.max(0, Math.min(topics.length - 1, i));
  drawStreet(); drawBoard(); centre(true);
}
$('.back').addEventListener('click', () => visit(current - 1));
$('.on').addEventListener('click', () => visit(current + 1));

/* The hills move slower than the shops */
const hills = $('.hills');
let frame = 0;
street.addEventListener('scroll', () => {
  frame ||= requestAnimationFrame(() => {
    frame = 0;
    const tile = shops[0].offsetWidth / 112 * 480;
    hills.style.transform = `translate3d(${-((street.scrollLeft * 0.25) % tile)}px, 0, 0)`;
  });
}, { passive: true });

/* ---- Menu board ---- */
const footer = el('div', { class: 'board-foot' }, langSwitch());
function drawBoard() {
  const t = topics[current], ready = t.id === 'drinks';
  const action = t.check ? 'Start the test' : t.done === t.total ? 'Practise again' : t.done ? 'Continue the lesson' : 'Start the lesson';
  $('.board').replaceChildren(
    el('div', { class: 'board-head' }, el('h1', { id: 'shop-name' }, hanzi(t.zh)),
      el('div', {}, meaning(t, 'p'), el('p', { text: t.check ? 'Not started' : t.done === t.total ? 'All words learnt' : `${t.done} of ${t.total} words learnt` })),
      el('button', { type: 'button', class: 'main-action', text: action, onclick: () => (ready ? openCard(words[0]) : $('.empty').scrollIntoView({ block: 'center', behavior: 'smooth' })) })),
    ready
      ? el('ul', { class: 'menu' }, ...words.map((w) => el('li', { class: w.phrase ? 'phrase' : '' },
        el('button', { type: 'button', onclick: () => openCard(w) }, hanzi(w.zh), el('span', { class: 'dots', 'aria-hidden': 'true' }), meaning(w), w.learnt ? pic('check') : el('span'), w.learnt ? el('span', { class: 'sr', text: 'Learnt' }) : null))))
      : el('p', { class: 'empty', text: 'This mockup has a menu for the Drinks shop only. The full app has words for each shop.' }),
    footer);
}

/* ---- Order slip: one cup for each five minutes ---- */
function drawSlip() {
  const weekend = isWeekend(), goal = weekend ? progress.weekendGoal : progress.weekdayGoal;
  const cups = Array.from({ length: goal / 5 }, (_, i) => {
    const cup = el('span', { class: 'cup' }, pic('drinks'), pic('drinks'));
    cup.style.setProperty('--fill', `${Math.max(0, Math.min(1, progress.minutes / 5 - i)) * 100}%`);
    return cup;
  });
  const line = (name, value) => el('div', {}, el('dt', { text: name }), el('dd', { text: value }));
  $('.slip').replaceChildren(
    el('h2', { id: 'slip-title', text: "Today's order" }),
    el('div', { class: 'cups', role: 'img', 'aria-label': `${progress.minutes} of ${goal} minutes complete` }, ...cups),
    el('dl', {}, line(weekend ? 'Weekend goal' : 'Weekday goal', `${progress.minutes} of ${goal} min`), line('Cards to review', String(progress.due)), line('Days in a row', String(progress.streak))),
    el('button', { type: 'button', class: 'secondary', onclick: () => show('review'), text: 'Review now' }));
  $('.streak').replaceChildren(pic('streak'), el('span', { text: `${progress.streak} days` }));
}

/* ---- Slang ---- */
function drawSlang() {
  $('.slang').replaceChildren(el('h2', { id: 'slang-title', text: 'Heard in Malaysia and Singapore' }), el('span', { class: 'person', 'aria-hidden': 'true' }),
    el('div', { class: 'bubble' }, el('div', { class: 'row2' }, hanzi(slang.zh), meaning(slang)), el('p', { text: slang.note })));
}

/* ---- Tabs and screens ---- */
const tabs = [['today', 'Today'], ['learn', 'Learn'], ['review', 'Review'], ['watch', 'Watch'], ['me', 'Me']];
let screen = 'today';
function drawTabs() {
  $('.tabs').replaceChildren(...tabs.map(([id, text]) => el('button', { type: 'button', 'aria-current': screen === id && 'page', onclick: () => show(id) }, pic(id), el('span', { text }))));
}
function show(id) {
  screen = id;
  $('#screen-review').hidden = id !== 'review';
  $('#screen-today').hidden = id === 'review';
  drawTabs();
  if (id !== 'review') { drawStreet(); centre(false); }
  const smooth = reducedMotion() ? 'auto' : 'smooth';
  if (id === 'learn') $('.board').scrollIntoView({ behavior: smooth });
  else if (id === 'watch' || id === 'me') $('.mock').scrollIntoView({ behavior: smooth });
  else scrollTo(0, 0);
}

function draw() { drawStreet(); drawBoard(); drawSlip(); drawSlang(); }
draw(); drawTabs(); centre(false);
onChange(draw);
new ResizeObserver(() => { drawStreet(); centre(false); }).observe(street);
pauseWhenHidden(scene);
reviewDeck($('.review'), icons, progress.due);
$('.mock-row').append(themeSwitch(), segmented('Sky', 'sky', [['now', 'Now'], ['day', 'Day'], ['dusk', 'Evening'], ['night', 'Night']]));
