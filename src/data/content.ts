import type { CustomWord } from '../core/backup';

/** Meaning in the three languages. HSK 2 and 3 have English only for now. */
export interface Meaning { en: string; ms?: string; ja?: string }
/** One word or phrase. */
export interface Word extends Meaning { zh: string; py: string; note?: string; phrase?: boolean; hsk?: number; custom?: boolean }
/** One line of a conversation. */
export interface Line extends Meaning { who: string; zh: string; py: string }
/** One station on the line. */
export interface Topic extends Meaning { id: string; order: number; zh: string; py: string; checked: boolean; words: Word[]; talk: Line[] }
/** One slang word with its example and sources. */
export interface Slang extends Word { group: 'local' | 'net'; from: string; tone: string; example: Word; sources: string[] }
/** One YouTube link. */
export interface Video { id: string; section: string; length: string; channel: string; title: string; why: string; topic?: string }

/** Address of a file next to the page, also when the site is in a sub-folder. */
export const asset = (path: string): string => new URL(path, document.baseURI).href;

const files = new Map<string, Promise<unknown>>();
/** Loads one data file. A second call gives the same data without a new download. */
export function load<T>(name: string): Promise<T> {
  let file = files.get(name);
  if (!file) {
    file = fetch(asset(`data/${name}`)).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json();
    });
    // Try again at the next call, for example after a tunnel.
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file as Promise<T>;
}

/** All words of the app. `words` finds a word from its Hanzi. */
export interface Library { topics: Topic[]; hsk: Record<1 | 2 | 3, Word[]>; slang: Slang[]; words: Map<string, Word> }

let library: Library;
/** Gives the words after `loadLibrary` is complete. */
export const lib = (): Library => library;

/** Loads all words before the first screen. The files are small, about 60 kB compressed. */
export async function loadLibrary(): Promise<Library> {
  const [topics, one, two, three, slang] = await Promise.all([
    load<Topic[]>('topics.json'), load<Word[]>('hsk1.json'), load<Word[]>('hsk2.json'), load<Word[]>('hsk3.json'), load<Slang[]>('slang.json'),
  ]);
  const words = new Map<string, Word>();
  // The topic text comes last, because it has all three languages and a note.
  for (const s of slang) words.set(s.zh, s);
  ([[1, one], [2, two], [3, three]] as const).forEach(([level, list]) => list.forEach((w) => words.set(w.zh, { ...w, hsk: level })));
  for (const t of topics) for (const w of t.words) words.set(w.zh, { ...w, hsk: words.get(w.zh)?.hsk });
  library = { topics, hsk: { 1: one, 2: two, 3: three }, slang, words };
  return library;
}

/** Adds the words of My class. A word that the app already has keeps its own text. */
export function addCustom(list: CustomWord[]): void {
  for (const w of list) if (!library.words.has(w.zh)) library.words.set(w.zh, { zh: w.zh, py: w.py, en: w.en, custom: true });
}

/** Stroke order of one character, in the format of Hanzi Writer. */
export interface Strokes { strokes: string[]; medians: number[][][] }
/** Finds the stroke order. It opens the larger files only when it needs them. */
export async function strokesOf(char: string): Promise<Strokes | null> {
  for (const n of [1, 2, 3]) {
    const found = (await load<Record<string, Strokes>>(`strokes${n}.json`))[char];
    if (found) return found;
  }
  return null;
}
