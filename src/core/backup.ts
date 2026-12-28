import type { DayRecord } from './progress';
import type { Card } from './srs';

/** A word that the user adds, for example from a class. */
export interface CustomWord {
  zh: string;
  py: string;
  en: string;
  added: number;
}
/** User settings. They go into the backup, but an import does not change them. */
export interface Settings {
  lang: 'en' | 'ms' | 'ja';
  theme: 'auto' | 'light' | 'dark';
  pinyin: boolean;
  weekday: number;
  weekend: number;
  newWords: number;
}
/** All user data. */
export interface Progress {
  cards: Card[];
  days: DayRecord[];
  /** Things that happened, with the time of the first one. */
  marks: Record<string, number>;
  custom: CustomWord[];
}
/** Content of a backup file. */
export interface Backup extends Progress {
  app: 'shangche';
  format: 1;
  exported: string;
  settings: Settings;
}

/** Largest backup file, in bytes. Three years of study need about 2 MB. */
export const MAX_BACKUP = 20_000_000;

const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumbers = (v: unknown, length: number): v is number[] => Array.isArray(v) && v.length === length && v.every(isNumber);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** These names can change the behaviour of JavaScript objects, so a file must not use them. */
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);

function numberMap(value: unknown, what: string): Record<string, number> {
  if (!isObject(value)) throw new Error(`The ${what} are not valid.`);
  const entries = Object.entries(value);
  if (entries.some(([k, v]) => UNSAFE.has(k) || k.length > 80 || !isNumber(v))) throw new Error(`The ${what} are not valid.`);
  return Object.fromEntries(entries) as Record<string, number>;
}

function card(value: unknown): Card {
  if (!isObject(value)) throw new Error('A card is not valid.');
  const dueAt = new Date(String(value.dueAt)), lastReviewAt = value.lastReviewAt === null ? null : new Date(String(value.lastReviewAt));
  const numbers = ['stability', 'stabilityFast', 'difficulty', 'state', 'reps', 'lapses', 'scheduledDays', 'learningStep'] as const;
  if (!isText(value.id, 40) || !isText(value.scheduleStatus, 20) || Number.isNaN(dueAt.getTime()) || Number.isNaN(lastReviewAt?.getTime() ?? 0) || numbers.some((k) => !isNumber(value[k]))) {
    throw new Error('A card is not valid.');
  }
  const n = Object.fromEntries(numbers.map((k) => [k, value[k]])) as Pick<Card, (typeof numbers)[number]>;
  return { ...n, id: value.id, scheduleStatus: value.scheduleStatus, dueAt, lastReviewAt };
}

function day(value: unknown): DayRecord {
  if (!isObject(value)) throw new Error('A day is not valid.');
  const numbers = ['sec', 'points', 'goal', 'newWords', 'right', 'wrong', 'talks'] as const;
  if (!isText(value.day, 10) || !DAY.test(value.day) || !isText(value.device, 60) || numbers.some((k) => !isNumber(value[k])) || !isNumbers(value.hours, 24) || !isNumbers(value.tones, 8)) {
    throw new Error('A day is not valid.');
  }
  const n = Object.fromEntries(numbers.map((k) => [k, value[k]])) as Pick<DayRecord, (typeof numbers)[number]>;
  return { ...n, key: `${value.day}|${value.device}`, day: value.day, device: value.device, hours: value.hours, tones: value.tones, misses: numberMap(value.misses, 'misses') };
}

function word(value: unknown): CustomWord {
  if (!isObject(value) || !isText(value.zh, 40) || !isText(value.py, 120) || !isText(value.en, 200) || !isNumber(value.added)) throw new Error('A word of My class is not valid.');
  return { zh: value.zh, py: value.py, en: value.en, added: value.added };
}

const list = (value: unknown, max: number): unknown[] => {
  if (!Array.isArray(value) || value.length > max) throw new Error('The file has a wrong or a too long list.');
  return value;
};

/**
 * Reads a backup file. It copies known fields only, so other content in the file never reaches the app.
 * @throws Error with a text for the user when the file is not a correct backup.
 */
export function readBackup(text: string): Progress {
  if (text.length > MAX_BACKUP) throw new Error('The file is too large for a backup.');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not a Shangche backup.');
  }
  if (!isObject(data) || data.app !== 'shangche') throw new Error('This file is not a Shangche backup.');
  if (data.format !== 1) throw new Error('This backup comes from a newer version. Update the app first.');
  return {
    cards: list(data.cards, 20_000).map(card),
    days: list(data.days, 20_000).map(day),
    marks: numberMap(data.marks, 'marks'),
    custom: list(data.custom, 5_000).map(word),
  };
}

/**
 * Joins two sets of progress. Nothing gets lost and the order does not matter.
 * A second import of the same file changes nothing.
 */
export function merge(a: Progress, b: Progress): Progress {
  const cards = new Map(a.cards.map((c) => [c.id, c]));
  for (const c of b.cards) {
    const own = cards.get(c.id);
    // The newer review knows more about the word.
    if (!own || (c.lastReviewAt?.getTime() ?? 0) > (own.lastReviewAt?.getTime() ?? 0)) cards.set(c.id, c);
  }
  const days = new Map(a.days.map((d) => [d.key, d]));
  for (const d of b.days) {
    const own = days.get(d.key);
    // The same device wrote both records, so the longer one is the later one.
    if (!own || d.sec > own.sec || (d.sec === own.sec && d.points > own.points)) days.set(d.key, d);
  }
  const marks = { ...a.marks };
  for (const [k, t] of Object.entries(b.marks)) marks[k] = Math.min(marks[k] ?? Infinity, t);
  const custom = new Map(a.custom.map((w) => [w.zh, w]));
  for (const w of b.custom) if (!custom.has(w.zh)) custom.set(w.zh, w);
  return { cards: [...cards.values()], days: [...days.values()], marks, custom: [...custom.values()] };
}
