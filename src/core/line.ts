import type { Meaning, Topic } from '../data/content';

/** One stop on the line: a topic or a practice check. */
export interface Stop extends Meaning { id: string; icon: string; zh: string; py: string; done: number; total: number; check?: 1 | 2 | 3; topic?: Topic }

const check = (level: 1 | 2 | 3, passed: boolean): Stop => ({
  id: `check${level}`, icon: 'check', check: level, zh: '考试', py: 'kǎo shì',
  en: `HSK ${level} practice check`, ms: `Latihan ujian HSK ${level}`, ja: `HSK ${level} 模擬テスト`, done: passed ? 1 : 0, total: 1,
});

/** Builds the line: 11 topics, the first check, 7 topics, the second check. */
export function stops(topics: Topic[], learnt: (zh: string) => boolean, marked: (name: string) => boolean): Stop[] {
  const line = topics.map((t): Stop => ({ id: t.id, icon: t.id, zh: t.zh, py: t.py, en: t.en, ms: t.ms, ja: t.ja, topic: t, done: t.words.filter((w) => learnt(w.zh)).length, total: t.words.length }));
  const places = line.findIndex((s) => s.id === 'places') + 1;
  return [...line.slice(0, places), check(1, marked('test:1')), ...line.slice(places), check(2, marked('test:2'))];
}
/** Finds the stop where the train is: the first one that is not complete. */
export const hereIndex = (line: Stop[]): number => {
  const i = line.findIndex((s) => s.done < s.total);
  return i < 0 ? line.length - 1 : i;
};
