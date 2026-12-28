import { addDays, daysInMonth, monthOf, type DayKey } from './day';
import { streak, type DayTotal } from './progress';

/** Numbers of one month for the story cards. `null` means that there is not enough data. */
export interface Recap {
  month: string;
  minutes: number;
  /** Study minutes for each day of the month. */
  daily: number[];
  daysDone: number;
  newWords: number;
  reviews: number;
  /** Correct answers from 0 to 100. */
  correct: number | null;
  longest: number;
  hardest: { zh: string; times: number } | null;
  weakestTone: { tone: number; correct: number } | null;
  bestHour: number | null;
  points: number;
  /** Minutes of the month before, for the comparison. */
  before: number;
}

const top = (values: number[]) => values.reduce((best, n, i) => (n > (values[best] ?? 0) ? i : best), 0);

/** Calculates the monthly recap from the day totals. All data stays on the device. */
export function recap(month: string, days: Map<DayKey, DayTotal>): Recap {
  const keys = daysInMonth(month);
  const rows = keys.map((k) => days.get(k)).filter((d) => d !== undefined);
  const sum = (pick: (d: DayTotal) => number) => rows.reduce((n, d) => n + pick(d), 0);
  const misses = new Map<string, number>();
  for (const d of rows) for (const [zh, n] of Object.entries(d.misses)) misses.set(zh, (misses.get(zh) ?? 0) + n);
  const hardest = [...misses].sort((a, b) => b[1] - a[1])[0];
  const hours = Array.from({ length: 24 }, (_, h) => sum((d) => d.hours[h] ?? 0));
  // A tone needs 5 answers. With fewer answers, one mistake would decide the result.
  const tones = [1, 2, 3, 4]
    .map((tone) => ({ tone, right: sum((d) => d.tones[tone * 2 - 2] ?? 0), wrong: sum((d) => d.tones[tone * 2 - 1] ?? 0) }))
    .filter((t) => t.right + t.wrong >= 5)
    .map((t) => ({ tone: t.tone, correct: Math.round((100 * t.right) / (t.right + t.wrong)) }))
    .sort((a, b) => a.correct - b.correct);
  const right = sum((d) => d.right), answers = right + sum((d) => d.wrong);
  const last = keys[keys.length - 1]!;
  const previous = monthOf(addDays(`${month}-01`, -1));
  const before = daysInMonth(previous).reduce((n, k) => n + (days.get(k)?.sec ?? 0), 0);
  return {
    month,
    minutes: Math.round(sum((d) => d.sec) / 60),
    daily: keys.map((k) => Math.round((days.get(k)?.sec ?? 0) / 60)),
    daysDone: rows.filter((d) => d.done).length,
    newWords: sum((d) => d.newWords),
    reviews: answers,
    correct: answers ? Math.round((100 * right) / answers) : null,
    longest: streak((k) => days.get(k)?.done ?? false, keys[0], last).longest,
    hardest: hardest ? { zh: hardest[0], times: hardest[1] } : null,
    weakestTone: tones[0] ?? null,
    bestHour: hours.some((n) => n > 0) ? top(hours) : null,
    points: sum((d) => d.points),
    before: Math.round(before / 60),
  };
}
