import { expect, type Page } from '@playwright/test';

/** Opens a screen and waits for its title. */
export async function open(page: Page, path = ''): Promise<void> {
  await page.goto(`./#/${path}`);
  await expect(page.locator('h1')).toBeVisible();
}

/** Collects errors of the page. The security rules also report here. */
export function errors(page: Page): string[] {
  const list: string[] = [];
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') list.push(m.text()); });
  return list;
}

interface Word { zh: string; en: string }
/** Answers one quiz question from the word data, like a person who knows the words. */
export async function answerQuestion(page: Page, topic: string, right = true): Promise<void> {
  const words = await page.evaluate(async (id) => ((await (await fetch('data/topics.json')).json()) as { id: string; words: Word[] }[]).find((t) => t.id === id)!.words, topic);
  const question = page.locator('.question');
  const ask = await question.locator('.ask').textContent();
  const plain = (sel: string) => question.locator(sel).evaluate((n) => { const c = n.cloneNode(true) as HTMLElement; c.querySelectorAll('rt').forEach((r) => r.remove()); return c.textContent!.trim(); });
  let answer = '';
  if (ask!.startsWith('What does')) { const zh = await plain('.prompt .zh'); answer = words.find((w) => w.zh === zh)!.en; }
  else if (ask!.startsWith('How do')) { const en = await plain('.prompt .meaning'); answer = words.find((w) => w.en === en)!.zh; }
  else throw new Error(`Unknown question: ${ask}`);
  const options = question.locator('.options button'), texts = (await options.allTextContents()).map((t) => t.trim());
  const at = texts.indexOf(answer);
  expect(at, `${answer} in ${texts.join(' | ')}`).toBeGreaterThanOrEqual(0);
  await options.nth(right ? at : (at + 1) % texts.length).click();
  await expect(question.locator('.verdict')).toContainText(right ? 'Correct.' : 'Not this time');
  await question.getByRole('button', { name: 'Next' }).click();
}

/** Completes one lesson of 5 words. */
export async function lesson(page: Page, topic: string, mistakes = 0): Promise<void> {
  await open(page, `lesson/${topic}`);
  for (let i = 0; i < 5; i++) await page.locator('.intro').getByRole('button', { name: 'Next' }).click();
  for (let i = 0; i < 10 + mistakes; i++) await answerQuestion(page, topic, i >= mistakes);
  await expect(page.locator('h1')).toHaveText('Lesson complete');
}
