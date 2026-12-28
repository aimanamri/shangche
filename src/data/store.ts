import { useEffect, useState } from 'preact/hooks';
import { CONFIG } from '../config';
import { merge, readBackup, type Backup, type CustomWord, type Progress, type Settings } from '../core/backup';
import { dayKey, type DayKey } from '../core/day';
import { allowedPoints, creditTime, emptyDay, goalFor, streak, totals, type DayRecord, type DayTotal, type Streak } from '../core/progress';
import { due, newCard, rate, type Card, type Grade } from '../core/srs';
import { addCustom, lib } from './content';
import { clearAll, db, readAll, writeAll } from './db';

/** Settings at the first start. */
export const DEFAULTS: Settings = { lang: 'en', theme: 'auto', pinyin: true, weekday: CONFIG.weekdayGoal, weekend: CONFIG.weekendGoal, newWords: CONFIG.newWordsPerDay };

/** Data in memory. Screens read it, and only the functions in this file change it. */
interface State {
  settings: Settings;
  cards: Map<string, Card>;
  days: Map<string, DayRecord>;
  marks: Record<string, number>;
  custom: CustomWord[];
  /** Random name of this browser. It is not personal data. */
  device: string;
  /** False when the browser cannot save, for example in some private windows. */
  saved: boolean;
}
const state: State = { settings: { ...DEFAULTS }, cards: new Map(), days: new Map(), marks: {}, custom: [], device: 'memory', saved: true };

const listeners = new Set<() => void>();
const changed = () => { for (const fn of listeners) fn(); };
/** Reads the store and draws the component again after each change. */
export function useStore(): State {
  const [, redraw] = useState(0);
  useEffect(() => {
    const fn = () => redraw((n) => n + 1);
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);
  return state;
}

/** Runs one save. A failure shows a message in the app, and the study can go on. */
async function save(work: () => Promise<unknown>): Promise<void> {
  try {
    await work();
  } catch (error) {
    console.error('Save failed', error);
    if (state.saved) { state.saved = false; changed(); }
  }
}

/** Reads everything from the database before the first screen. */
export async function openStore(): Promise<State> {
  try {
    const d = await db();
    const [progress, settings, device] = await Promise.all([readAll(), d.get('kv', 'settings'), d.get('kv', 'device')]);
    fill(progress);
    state.settings = { ...DEFAULTS, ...(settings as Partial<Settings> | undefined) };
    state.device = (device as string | undefined) ?? crypto.randomUUID();
    if (!device) await d.put('kv', state.device, 'device');
  } catch (error) {
    console.error('Database not available', error);
    state.saved = false;
  }
  applySettings();
  return state;
}
function fill(p: Progress): void {
  state.cards = new Map(p.cards.map((c) => [c.id, c]));
  state.days = new Map(p.days.map((d) => [d.key, d]));
  state.marks = p.marks;
  state.custom = p.custom;
  addCustom(p.custom);
}

/* ---- Settings ---- */

const dark = matchMedia('(prefers-color-scheme: dark)');
function applySettings(): void {
  const root = document.documentElement, { theme, pinyin } = state.settings;
  root.dataset.theme = theme === 'auto' ? (dark.matches ? 'dark' : 'light') : theme;
  root.dataset.pinyin = pinyin ? 'on' : 'off';
  // boot.js reads this before the first paint, because the database is too slow for that.
  try { localStorage.setItem('shangche.theme', theme); } catch { /* private window */ }
}
dark.addEventListener('change', () => { applySettings(); changed(); });

/** Changes one or more settings and saves them. */
export function setSettings(patch: Partial<Settings>): void {
  state.settings = { ...state.settings, ...patch };
  applySettings();
  changed();
  void save(async () => (await db()).put('kv', state.settings, 'settings'));
}

/* ---- Days, time and points ---- */

/** The present study day. */
export const today = (): DayKey => dayKey(new Date());
/** Goal of today in minutes. */
export const goalToday = (): number => goalFor(today(), state.settings);

function record(): DayRecord {
  const day = today(), key = `${day}|${state.device}`;
  let r = state.days.get(key);
  if (!r) {
    r = emptyDay(day, state.device, goalToday());
    state.days.set(key, r);
  }
  // A new goal in Settings counts for today, but not for the days before.
  r.goal = goalToday();
  return r;
}
const saveDay = (r: DayRecord) => save(async () => (await db()).put('days', { ...r }));

/** Gets the totals of all days. */
export const dayTotals = (): Map<DayKey, DayTotal> => totals(state.days.values());
/** Counts the streak from the saved days. */
export function currentStreak(days = dayTotals()): Streak {
  const first = [...days.keys()].sort()[0];
  return streak((d) => days.get(d)?.done ?? false, first, today());
}
/** Points of all days. */
export const allPoints = (days = dayTotals()): number => [...days.values()].reduce((n, d) => n + d.points, 0);

type Change = { points?: number; newWords?: number; right?: number; wrong?: number; talks?: number; miss?: string; tone?: { tone: number; right: boolean } };
/** Adds an answer, a word or points to today. */
export function addToDay(c: Change): void {
  const r = record(), total = dayTotals().get(r.day)?.points ?? 0;
  r.points += allowedPoints(total, c.points ?? 0);
  r.newWords += c.newWords ?? 0;
  r.right += c.right ?? 0;
  r.wrong += c.wrong ?? 0;
  r.talks += c.talks ?? 0;
  if (c.miss) r.misses[c.miss] = (r.misses[c.miss] ?? 0) + 1;
  if (c.tone) { const i = c.tone.tone * 2 - (c.tone.right ? 2 : 1); r.tones[i] = (r.tones[i] ?? 0) + 1; }
  void saveDay(r);
  changed();
}

let lastTick = Date.now(), lastActive = Date.now(), unsaved = 0;
/** Keeps the timer on until a time, for example while a video plays. */
export const keepActive = (until = Date.now()): void => { lastActive = Math.max(lastActive, until); };
/** Stops the extra time when a video closes early. */
export const stopActive = (): void => { lastActive = Math.min(lastActive, Date.now()); };

/** Event name for the moment when the daily goal is complete. */
export const GOAL_EVENT = 'shangche:goal';

function tick(): void {
  const now = Date.now();
  const add = creditTime(lastTick, now, lastActive, document.visibilityState === 'visible') / 1000;
  lastTick = now;
  if (add <= 0) return;
  const r = record(), before = dayTotals().get(r.day)?.done ?? false;
  r.sec += add;
  const hour = new Date(now).getHours();
  r.hours[hour] = (r.hours[hour] ?? 0) + add;
  unsaved += add;
  if (!before && dayTotals().get(r.day)?.done) {
    addToDay({ points: CONFIG.points.dailyGoal });
    dispatchEvent(new CustomEvent(GOAL_EVENT));
  }
  // Saving every second would wake the disk too often.
  if (unsaved >= 10) { unsaved = 0; void saveDay(r); }
  if (Math.floor(r.sec / 60) !== Math.floor((r.sec - add) / 60)) changed();
}
/** Starts the study timer. */
export function startTimer(): void {
  for (const type of ['pointerdown', 'keydown', 'scroll', 'pointermove']) addEventListener(type, () => keepActive(), { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && unsaved > 0) { unsaved = 0; void saveDay(record()); }
    lastTick = Date.now();
  });
  lastTick = Date.now();
  setInterval(tick, 1000);
}

/* ---- Words and reviews ---- */

/** Cards that you must review now. */
export const dueCards = (now = new Date()): Card[] => due(state.cards.values(), now).filter((c) => lib().words.has(c.id));
/** New words of today on all devices. */
export const newToday = (): number => dayTotals().get(today())?.newWords ?? 0;

const saveCard = (c: Card) => { state.cards.set(c.id, c); void save(async () => (await db()).put('cards', c)); };

/**
 * Puts a new word into your reviews.
 * @param grade - 3 for a word without a mistake in the lesson, 1 or 2 for a difficult word.
 */
export function learnWord(zh: string, grade: Grade): void {
  if (state.cards.has(zh)) return;
  const now = new Date();
  saveCard(rate(newCard(zh, now), grade, now));
  addToDay({ newWords: 1, points: CONFIG.points.newWord });
}
/** Saves the answer of a review and plans the next one. */
export function reviewWord(zh: string, grade: Grade): void {
  const card = state.cards.get(zh);
  if (!card) return;
  saveCard(rate(card, grade, new Date()));
  answer(zh, grade > 1);
}
/** Counts a quiz answer. It does not change the review plan. */
export const answer = (zh: string, right: boolean): void =>
  addToDay(right ? { right: 1, points: CONFIG.points.review } : { wrong: 1, miss: zh });

/** Remembers that something happened, for example a passed check. Only the first time counts. */
export function setMark(name: string): void {
  if (state.marks[name]) return;
  const now = Date.now();
  state.marks[name] = now;
  void save(async () => (await db()).put('marks', now, name));
  changed();
}

/** Adds a word to My class and puts it into the reviews. */
export function addCustomWord(w: Omit<CustomWord, 'added'>): void {
  const word = { ...w, added: Date.now() };
  state.custom = [...state.custom.filter((c) => c.zh !== w.zh), word];
  addCustom([word]);
  void save(async () => (await db()).put('custom', word));
  learnWord(w.zh, 2);
  changed();
}
/** Removes a word from My class. The card stays when the word is also in a topic or in HSK. */
export function removeCustomWord(zh: string): void {
  state.custom = state.custom.filter((c) => c.zh !== zh);
  const own = lib().words.get(zh)?.custom;
  if (own) { lib().words.delete(zh); state.cards.delete(zh); }
  void save(async () => { const d = await db(); await d.delete('custom', zh); if (own) await d.delete('cards', zh); });
  changed();
}

/* ---- Backup ---- */

const progress = (): Progress => ({ cards: [...state.cards.values()], days: [...state.days.values()], marks: state.marks, custom: state.custom });

/** Makes the text of a backup file. */
export function backupText(): string {
  const data: Backup = { app: 'shangche', format: 1, exported: new Date().toISOString(), settings: state.settings, ...progress() };
  setBackupTime();
  return JSON.stringify(data);
}
/** Remembers the last backup on this device, so the app can ask for the next one. */
function setBackupTime(): void {
  try { localStorage.setItem('shangche.backup', String(Date.now())); } catch { /* private window */ }
}
/** Days since the last backup, or since the first study day. `null` means no progress yet. */
export function daysWithoutBackup(): number | null {
  let last = 0;
  try { last = Number(localStorage.getItem('shangche.backup')) || 0; } catch { /* private window */ }
  const first = [...state.days.values()].map((d) => d.day).sort()[0];
  if (!first) return null;
  return Math.floor((Date.now() - (last || new Date(`${first}T12:00:00`).getTime())) / 86_400_000);
}
/**
 * Adds a backup file to the present progress.
 * @returns Number of words and study days after the import.
 */
export async function importBackup(text: string): Promise<{ words: number; days: number }> {
  const joined = merge(progress(), readBackup(text));
  await writeAll(joined);
  fill(joined);
  changed();
  return { words: state.cards.size, days: dayTotals().size };
}
/** Deletes all progress on this device. It cannot be undone. */
export async function deleteAll(): Promise<void> {
  await clearAll();
  try { for (const key of ['shangche.theme', 'shangche.backup']) localStorage.removeItem(key); } catch { /* private window */ }
  location.reload();
}
