import { CITIES, CONFIG } from '../config';
import { addDays, isWeekend, type DayKey } from './day';

/**
 * What one device recorded on one study day.
 * Each device writes its own record, so a merge of two devices never loses time.
 */
export interface DayRecord {
  /** `day|device`, the key in the database. */
  key: string;
  day: DayKey;
  device: string;
  /** Study time in seconds. */
  sec: number;
  points: number;
  /** Goal in minutes on that day. A later change of the setting does not change the past. */
  goal: number;
  /** Study time in seconds for each hour of the clock, 0 to 23. */
  hours: number[];
  newWords: number;
  right: number;
  wrong: number;
  /** Tone answers: right and wrong for tone 1, then for tone 2, and so on. */
  tones: number[];
  /** Words with a wrong answer, and how many times. */
  misses: Record<string, number>;
  talks: number;
}

/** Makes an empty record for the first study second of a day. */
export function emptyDay(day: DayKey, device: string, goal: number): DayRecord {
  return { key: `${day}|${device}`, day, device, sec: 0, points: 0, goal, hours: Array(24).fill(0), newWords: 0, right: 0, wrong: 0, tones: Array(8).fill(0), misses: {}, talks: 0 };
}

/** Picks the goal in minutes for a day. */
export const goalFor = (day: DayKey, goals: { weekday: number; weekend: number }): number => (isWeekend(day) ? goals.weekend : goals.weekday);

/** Sum of all devices for one day. */
export type DayTotal = Omit<DayRecord, 'key' | 'device'> & { done: boolean };

const addAll = (a: number[], b: number[]) => a.map((n, i) => n + (b[i] ?? 0));

/** Adds the records of all devices, because you can study on the phone and on the computer on one day. */
export function totals(records: Iterable<DayRecord>): Map<DayKey, DayTotal> {
  const out = new Map<DayKey, DayTotal>();
  for (const { key: _key, device: _device, ...r } of records) {
    const t = out.get(r.day);
    const misses = { ...t?.misses };
    for (const [zh, n] of Object.entries(r.misses)) misses[zh] = (misses[zh] ?? 0) + n;
    const sum: DayTotal = t
      ? { ...t, sec: t.sec + r.sec, points: t.points + r.points, goal: Math.max(t.goal, r.goal), hours: addAll(t.hours, r.hours), newWords: t.newWords + r.newWords, right: t.right + r.right, wrong: t.wrong + r.wrong, tones: addAll(t.tones, r.tones), talks: t.talks + r.talks, misses }
      : { ...r, misses, done: false };
    sum.done = sum.sec >= sum.goal * 60;
    out.set(r.day, sum);
  }
  return out;
}

/** Result of the streak count. */
export interface Streak {
  current: number;
  longest: number;
  /** Rest days that you can still use. */
  rest: number;
  /** Days that a rest day saved. */
  rested: Set<DayKey>;
}

/**
 * Counts complete days in a row. A rest day keeps the streak but does not make it longer.
 * @param complete - Tells if the goal of a day is complete.
 * @param first - First day with data.
 * @param today - Today is still open, so it can never break the streak.
 */
export function streak(complete: (day: DayKey) => boolean, first: DayKey | undefined, today: DayKey): Streak {
  const out: Streak = { current: 0, longest: 0, rest: 0, rested: new Set() };
  if (!first) return out;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (complete(day)) {
      out.current += 1;
      out.longest = Math.max(out.longest, out.current);
      if (out.current % CONFIG.restDayEvery === 0) out.rest = Math.min(CONFIG.maxRestDays, out.rest + 1);
    } else if (day === today) {
      break;
    } else if (out.current > 0 && out.rest > 0) {
      out.rest -= 1;
      out.rested.add(day);
    } else {
      out.current = 0;
    }
  }
  return out;
}

/** Points that you need for a level. Each level needs 150 points more than the level before it. */
export const pointsForLevel = (level: number): number => 75 * level * (level - 1);

/** Finds the level and the way to the next one. The last level has no next one. */
export function levelOf(points: number): { level: number; from: number; to: number | null; city: (typeof CITIES)[number] } {
  let level = 1;
  while (level < CITIES.length && points >= pointsForLevel(level + 1)) level += 1;
  return { level, from: pointsForLevel(level), to: level < CITIES.length ? pointsForLevel(level + 1) : null, city: CITIES[level - 1]! };
}

/** Limits the points of one day, so empty taps do not help. */
export const allowedPoints = (today: number, wanted: number): number => Math.max(0, Math.min(wanted, CONFIG.points.dailyLimit - today));

/**
 * Gives the study time between two ticks of the timer, in milliseconds.
 * @param last - Time of the last tick.
 * @param now - Time of this tick.
 * @param active - Time of the last touch, key or scroll.
 * @param visible - False when the app is in the background.
 */
export function creditTime(last: number, now: number, active: number, visible: boolean): number {
  if (!visible) return 0;
  const until = Math.min(now, active + CONFIG.idleAfter);
  // A sleeping device gives one very long tick. The limit removes it.
  return Math.min(Math.max(0, until - last), 5_000);
}

/** Numbers that the badges use. */
export interface BadgeInput {
  longest: number;
  words: number;
  toneRight: number;
  topics: number;
  talks: number;
  tests: number;
  minutes: number;
}
/** One stamp for the stamp book on the Me page. */
export interface Badge {
  id: string;
  name: string;
  how: string;
  icon: string;
  have: number;
  need: number;
}

/** Lists all badges with the present number, so an open badge shows what is left. */
export function badges(n: BadgeInput): Badge[] {
  const row = (id: string, icon: string, name: string, how: string, have: number, need: number): Badge => ({ id, icon, name, how, have: Math.min(have, need), need });
  return [
    row('streak3', 'flame', '3 days', 'Complete your goal 3 days in a row', n.longest, 3),
    row('streak7', 'flame', 'One week', 'Complete your goal 7 days in a row', n.longest, 7),
    row('streak30', 'flame', '30 days', 'Complete your goal 30 days in a row', n.longest, 30),
    row('streak100', 'flame', '100 days', 'Complete your goal 100 days in a row', n.longest, 100),
    row('words25', 'review', '25 words', 'Learn 25 words', n.words, 25),
    row('words100', 'review', '100 words', 'Learn 100 words', n.words, 100),
    row('words300', 'review', '300 words', 'Learn 300 words, the size of HSK 1', n.words, 300),
    row('words1000', 'review', '1,000 words', 'Learn 1,000 words, the size of HSK 1 to 3', n.words, 1000),
    row('tones100', 'tones', 'Good ear', 'Hear 100 tones correctly', n.toneRight, 100),
    row('topic1', 'today', 'First station', 'Learn all words of one station', n.topics, 1),
    row('topic18', 'malaysia', 'Full line', 'Learn all words of all 18 stations', n.topics, 18),
    row('talk10', 'greetings', 'Small talk', 'Practise 10 conversations', n.talks, 10),
    row('test1', 'check', 'Checked', 'Pass one HSK practice check', n.tests, 1),
    row('test3', 'check', 'All checked', 'Pass the practice checks for HSK 1, 2 and 3', n.tests, 3),
    row('hours10', 'time', '10 hours', 'Study for 10 hours', Math.floor(n.minutes / 60), 10),
    row('hours50', 'time', '50 hours', 'Study for 50 hours', Math.floor(n.minutes / 60), 50),
  ];
}
