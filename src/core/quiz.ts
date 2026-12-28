/** Returns a random number from 0 up to 1. Tests give their own function. */
export type Random = () => number;

/** Mixes a copy of a list (Fisher-Yates). */
export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Picks wrong answers for a question. Two answers never look the same.
 * @param right - Correct item.
 * @param pool - Items to pick from.
 * @param show - Text on the button. It must be different for each answer.
 * @param count - Number of buttons.
 */
export function choices<T>(right: T, pool: readonly T[], show: (item: T) => string, count = 4, random: Random = Math.random): T[] {
  const used = new Set([show(right)]);
  const wrong: T[] = [];
  for (const item of shuffle(pool, random)) {
    if (wrong.length === count - 1) break;
    if (used.has(show(item))) continue;
    used.add(show(item));
    wrong.push(item);
  }
  return shuffle([right, ...wrong], random);
}
