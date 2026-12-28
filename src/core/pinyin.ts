const MARKS: Record<string, number> = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };

/** One character and its syllable. Punctuation has an empty syllable. */
export type Pair = [char: string, syllable: string];

const spoken = (char: string) => /[\u3400-\u9fff0-9]/.test(char);

/** Puts each syllable with its character. The Python build checks that both have the same length. */
export function pairs(zh: string, py: string): Pair[] {
  const syllables = py.split(' ');
  let n = 0;
  return [...zh].map((char) => [char, spoken(char) ? (syllables[n++] ?? '') : '']);
}

/** Lists the characters that can have a stroke order. */
export const characters = (zh: string): string[] => [...zh].filter((c) => /[\u3400-\u9fff]/.test(c));

/** Splits a syllable into letters and a tone from 1 to 5. The neutral tone is 5. ü becomes v. */
export function splitTone(syllable: string): { letters: string; tone: number } {
  let letters = '', tone = 5;
  for (const char of syllable.toLowerCase().normalize('NFD')) {
    if (MARKS[char]) tone = MARKS[char];
    else if (char === '\u0308') letters = `${letters.slice(0, -1)}v`;
    else letters += char;
  }
  return { letters, tone };
}

/** Makes text easy to compare: no tones, no spaces, no punctuation, and v for ü. */
export const plain = (text: string): string =>
  splitTone(text.replace(/u:/gi, 'ü')).letters.replace(/[^a-z\u3400-\u9fff]/g, '');

/** Checks a typed answer. It accepts the Hanzi, or the Pinyin with or without tones. */
export function matches(answer: string, zh: string, py: string): boolean {
  const typed = plain(answer.replace(/[1-5]/g, ''));
  return typed !== '' && (typed === plain(zh) || typed === plain(py));
}

/** Writes a syllable with a tone mark, for the Pinyin table. */
export function mark(letters: string, tone: number): string {
  const text = letters.replace('v', 'ü');
  const sign = Object.keys(MARKS)[tone - 1];
  if (!sign) return text;
  // The mark goes on a or e, on the o of ou, or on the last vowel.
  const at = /[ae]/.exec(text)?.index ?? (text.includes('ou') ? text.indexOf('o') : Math.max(...['i', 'o', 'u', 'ü'].map((v) => text.lastIndexOf(v))));
  return at < 0 ? text : (text.slice(0, at + 1) + sign + text.slice(at + 1)).normalize('NFC');
}
