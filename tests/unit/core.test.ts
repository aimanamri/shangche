import { describe, expect, it, vi } from 'vitest';
import { CONFIG } from '../../src/config';
import { merge, readBackup, type Progress } from '../../src/core/backup';
import { calendarFile } from '../../src/core/calendar';
import { addDays, dayKey, daysInMonth, isWeekend } from '../../src/core/day';
import { mark, matches, pairs, splitTone } from '../../src/core/pinyin';
import { allowedPoints, creditTime, emptyDay, goalFor, levelOf, pointsForLevel, streak, totals } from '../../src/core/progress';
import { choices, shuffle } from '../../src/core/quiz';
import { recap } from '../../src/core/recap';
import { due, newCard, rate } from '../../src/core/srs';

const study = (day: string, minutes: number, device = 'phone') => ({ ...emptyDay(day, device, 20), sec: minutes * 60 });

describe('study day', () => {
  it('ends at 03:00', () => {
    expect(dayKey(new Date(2026, 11, 29, 2, 59))).toBe('2026-12-28');
    expect(dayKey(new Date(2026, 11, 29, 3, 0))).toBe('2026-12-29');
    expect(dayKey(new Date(2027, 0, 1, 0, 30))).toBe('2026-12-31');
  });
  it('knows the weekend from the study day, not from the clock', () => {
    expect(isWeekend(dayKey(new Date(2026, 11, 26, 1, 0)))).toBe(false); // Saturday 01:00 is still Friday
    expect(isWeekend(dayKey(new Date(2026, 11, 28, 1, 0)))).toBe(true); // Monday 01:00 is still Sunday
    expect(goalFor('2026-12-26', { weekday: 20, weekend: 40 })).toBe(40);
    expect(goalFor('2026-12-28', { weekday: 20, weekend: 40 })).toBe(20);
  });
  it('adds days over a month, a leap day and a clock change', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29');
    expect(daysInMonth('2028-02')).toHaveLength(29);
  });
  it('uses the local clock after a flight to another time zone', () => {
    const moment = new Date('2026-12-28T17:30:00Z');
    vi.stubEnv('TZ', 'Asia/Kuala_Lumpur');
    const home = dayKey(new Date(moment)); // 01:30 on the 29th
    vi.stubEnv('TZ', 'Asia/Tokyo');
    const away = dayKey(new Date(moment)); // 02:30 on the 29th
    vi.stubEnv('TZ', 'Europe/London');
    const far = dayKey(new Date(moment)); // 17:30 on the 28th
    vi.unstubAllEnvs();
    expect([home, away, far]).toEqual(['2026-12-28', '2026-12-28', '2026-12-28']);
  });
});

describe('streak', () => {
  const run = (done: string[], today: string) => streak((d) => done.includes(d), done[0], today);
  const from = (first: string, n: number) => Array.from({ length: n }, (_, i) => addDays(first, i));
  it('is empty without data', () => expect(streak(() => false, undefined, '2026-12-28').current).toBe(0));
  it('stays when today is not complete yet', () => expect(run(from('2026-12-01', 3), '2026-12-04').current).toBe(3));
  it('breaks after a missed day without a rest day', () => {
    const s = run(from('2026-12-01', 3), '2026-12-05');
    expect([s.current, s.longest]).toEqual([0, 3]);
  });
  it('earns one rest day in 7 days and uses it', () => {
    const s = run(from('2026-12-01', 7), '2026-12-09');
    expect([s.current, s.rest, [...s.rested]]).toEqual([7, 0, ['2026-12-08']]);
  });
  it('keeps 2 rest days at most', () => expect(run(from('2026-11-01', 28), '2026-11-28').rest).toBe(2));
  it('breaks when all rest days are used', () => expect(run(from('2026-11-01', 14), '2026-11-18').current).toBe(0));
  it('adds the time of two devices', () => {
    const t = totals([study('2026-12-28', 12), study('2026-12-28', 8, 'laptop')]);
    expect(t.get('2026-12-28')).toMatchObject({ sec: 1200, done: true });
  });
  it('does not change a past day when the goal changes', () => {
    expect(totals([{ ...study('2026-12-01', 20), goal: 20 }, { ...study('2026-12-02', 20), goal: 40 }]).get('2026-12-01')!.done).toBe(true);
  });
});

describe('timer', () => {
  it('counts only when the app is visible', () => {
    expect(creditTime(0, 1000, 0, true)).toBe(1000);
    expect(creditTime(0, 1000, 0, false)).toBe(0);
  });
  it('stops 60 seconds after the last action', () => {
    expect(creditTime(60_500, 61_500, 1_000, true)).toBe(500);
    expect(creditTime(70_000, 71_000, 1_000, true)).toBe(0);
  });
  it('ignores a long sleep of the device', () => expect(creditTime(0, 3_600_000, 3_600_000, true)).toBe(5_000));
});

describe('points and levels', () => {
  it('stops at the daily limit', () => {
    expect(allowedPoints(CONFIG.points.dailyLimit - 1, 5)).toBe(1);
    expect(allowedPoints(CONFIG.points.dailyLimit, 5)).toBe(0);
  });
  it('starts at Kuala Lumpur and ends at Beijing', () => {
    expect(levelOf(0)).toMatchObject({ level: 1, from: 0, to: 150 });
    expect(levelOf(pointsForLevel(2)).level).toBe(2);
    expect(levelOf(1e9)).toMatchObject({ level: 13, to: null });
  });
});

describe('pinyin', () => {
  it('skips punctuation', () => expect(pairs('你好，妈！', 'nǐ hǎo mā')).toEqual([['你', 'nǐ'], ['好', 'hǎo'], ['，', ''], ['妈', 'mā'], ['！', '']]));
  it('finds the tone', () => {
    expect(splitTone('nǚ')).toEqual({ letters: 'nv', tone: 3 });
    expect(splitTone('ma')).toEqual({ letters: 'ma', tone: 5 });
  });
  it('accepts Hanzi and Pinyin with or without tones', () => {
    for (const text of ['咖啡', 'kafei', 'Kā Fēi', 'ka1 fei1', ' ka fei ']) expect(matches(text, '咖啡', 'kā fēi')).toBe(true);
    for (const text of ['nv er', 'nüer', 'nu:3 er2']) expect(matches(text, '女儿', 'nǚ ér')).toBe(true);
    for (const text of ['', '?', 'cafe']) expect(matches(text, '咖啡', 'kā fēi')).toBe(false);
  });
  it('puts the mark on the correct letter', () => {
    expect([['hao', 3], ['xie', 4], ['dou', 1], ['gui', 4], ['liu', 2], ['nv', 3], ['lve', 4], ['ma', 5]].map(([l, t]) => mark(l as string, t as number))).toEqual(['hǎo', 'xiè', 'dōu', 'guì', 'liú', 'nǚ', 'lüè', 'ma']);
  });
});

describe('quiz', () => {
  it('keeps all items', () => expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]));
  it('never shows two equal answers', () => {
    const pool = [{ t: 'a' }, { t: 'a' }, { t: 'b' }, { t: 'b' }, { t: 'c' }];
    for (let i = 0; i < 50; i += 1) {
      const shown = choices(pool[0]!, pool, (x) => x.t).map((x) => x.t);
      expect(shown).toContain('a');
      expect(new Set(shown).size).toBe(shown.length);
    }
  });
});

describe('reviews', () => {
  const now = new Date('2026-12-28T08:00:00Z');
  it('shows a good word later than a forgotten word', () => {
    const good = rate(newCard('好', now), 3, now), again = rate(newCard('坏', now), 1, now);
    expect(good.dueAt.getTime()).toBeGreaterThan(again.dueAt.getTime());
    expect(good.id).toBe('好');
    expect(due([good, again], new Date(now.getTime() + 3_600_000)).map((c) => c.id)).toEqual(['坏']);
  });
  it('makes the time longer after each good answer', () => {
    let card = rate(newCard('好', now), 3, now);
    const first = card.scheduledDays;
    card = rate(card, 3, card.dueAt);
    expect(card.scheduledDays).toBeGreaterThan(first);
  });
});

describe('backup', () => {
  const now = new Date('2026-12-28T08:00:00Z');
  const mine: Progress = { cards: [rate(newCard('茶', now), 3, now)], days: [study('2026-12-28', 12)], marks: { 'talk:drinks': 5 }, custom: [{ zh: '课', py: 'kè', en: 'class', added: 1 }] };
  const file = (p: Progress, extra = {}) => JSON.stringify({ app: 'shangche', format: 1, exported: '', settings: {}, ...p, ...extra });
  it('comes back without a change', () => expect(readBackup(file(mine))).toEqual(mine));
  it('merges in any order and changes nothing the second time', () => {
    const later = new Date('2026-12-30T08:00:00Z');
    const other: Progress = { cards: [rate(mine.cards[0]!, 3, later), newCard('水', now)], days: [study('2026-12-28', 15), study('2026-12-28', 5, 'laptop')], marks: { 'talk:drinks': 3, 'talk:food': 9 }, custom: [] };
    const ab = merge(mine, other), ba = merge(other, mine);
    const sorted = (p: Progress) => ({ ...p, cards: [...p.cards].sort((a, b) => a.id.localeCompare(b.id)), days: [...p.days].sort((a, b) => a.key.localeCompare(b.key)) });
    expect(sorted(ab)).toEqual(sorted(ba));
    expect(sorted(merge(ab, other))).toEqual(sorted(ab));
    expect(ab.cards.find((c) => c.id === '茶')!.reps).toBe(2);
    expect(totals(ab.days).get('2026-12-28')!.sec).toBe(20 * 60);
    expect(ab.marks).toEqual({ 'talk:drinks': 3, 'talk:food': 9 });
  });
  it('refuses wrong files', () => {
    expect(() => readBackup('hello')).toThrow('not a Shangche backup');
    expect(() => readBackup('{"app":"other"}')).toThrow('not a Shangche backup');
    expect(() => readBackup(file(mine, { format: 2 }))).toThrow('newer version');
    expect(() => readBackup(file(mine, { cards: [{ id: '茶' }] }))).toThrow('card');
    expect(() => readBackup(file(mine, { days: [{ ...study('2026-12-28', 1), sec: 'x' }] }))).toThrow('day');
    expect(() => readBackup(file(mine).replace('"talk:drinks"', '"__proto__"'))).toThrow('marks');
  });
  it('removes unknown fields', () => expect(readBackup(file(mine, { evil: '<script>' }))).not.toHaveProperty('evil'));
});

describe('recap', () => {
  it('finds the hardest word, the weakest tone and the best hour', () => {
    const a = study('2026-12-05', 30), b = study('2026-12-06', 25);
    a.hours[8] = 1800; b.hours[21] = 900; a.misses = { 四: 3, 十: 1 }; b.misses = { 十: 1 };
    a.tones = [9, 1, 3, 7, 1, 0, 8, 2]; a.right = 21; a.wrong = 10; a.newWords = 5;
    const r = recap('2026-12', totals([a, b, study('2026-11-30', 10)]));
    expect(r).toMatchObject({ minutes: 55, daysDone: 2, longest: 2, newWords: 5, hardest: { zh: '四', times: 3 }, weakestTone: { tone: 2, correct: 30 }, bestHour: 8, before: 10, correct: 68 });
  });
  it('has no result without data', () => expect(recap('2026-12', new Map())).toMatchObject({ minutes: 0, hardest: null, weakestTone: null, bestHour: null, correct: null }));
});

describe('calendar file', () => {
  it('repeats on the chosen days with an alarm', () => {
    vi.useFakeTimers();
    const text = calendarFile([{ days: [1, 2, 3, 4, 5], time: '07:30', minutes: 20 }], 'https://example.test/', new Date(2026, 11, 26, 10));
    vi.useRealTimers();
    expect(text).toContain('DTSTART:20261228T073000');
    expect(text).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    expect(text).toContain('BEGIN:VALARM');
    expect(text.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });
});
