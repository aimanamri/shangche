import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { answerQuestion, errors, lesson, open } from './help';

test('a lesson makes 5 cards, and they are there after a restart', async ({ page }) => {
  const found = errors(page);
  await lesson(page, 'drinks', 1);
  await expect(page.locator('.done-words li')).toHaveCount(5);
  await open(page, 'topic/drinks');
  await expect(page.locator('.page-head')).toContainText('5 of 18 words learnt');
  await page.reload();
  await expect(page.locator('.page-head')).toContainText('5 of 18 words learnt');
  await expect(page.locator('.word.learnt')).toHaveCount(5);
  expect(found).toEqual([]);
});

test('a word that you know goes to the reviews without questions', async ({ page }) => {
  await open(page, 'lesson/drinks');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'I know this word' }).click();
  await page.locator('.intro').getByRole('button', { name: 'Next' }).click();
  for (let i = 0; i < 2; i++) await answerQuestion(page, 'drinks');
  await expect(page.locator('.done-words li')).toHaveCount(5);
});

test('a review plans the next one', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T09:00:00+08:00') });
  await lesson(page, 'drinks');
  await open(page, 'review');
  await expect(page.locator('.review-head')).toContainText('0 cards left');
  await page.clock.setSystemTime(new Date('2027-01-08T09:00:00+08:00'));
  await page.reload();
  await expect(page.locator('.review-head')).toContainText('5 cards left');
  for (let left = 4; left >= 0; left--) {
    await expect(page.locator('.flash rt')).toHaveCount(0);
    await page.locator('.flash').click();
    await expect(page.locator('.flash rt').first()).toBeVisible();
    await page.getByRole('button', { name: 'Good' }).click();
    await expect(page.locator('.review-head')).toContainText(`${left} ${left === 1 ? 'card' : 'cards'} left`);
  }
  await expect(page.getByText('You reviewed 5 cards')).toBeVisible();
});

test('the study time runs only while you use the app, and the goal starts a streak', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T09:00:00+08:00') });
  await open(page);
  await expect(page.locator('.today')).toContainText('0 of 20 min');
  await page.keyboard.press('Shift');
  // No touch for ten minutes: only the first minute counts.
  await page.clock.runFor('10:00');
  await expect(page.locator('.today')).toContainText('1 of 20 min');
  for (let i = 0; i < 20; i++) { await page.keyboard.press('Shift'); await page.clock.runFor(59_000); }
  await expect(page.locator('.today')).toContainText('Your goal for today is complete.');
  await expect(page.locator('.streak')).toContainText('1 day');
  await open(page, 'me');
  await expect(page.locator('.bars .done')).toHaveCount(1);
  await open(page, 'recap/2026-12');
  await expect(page.locator('.story-big')).toHaveText(/^2[01] min$/);
});

test('a backup file brings the progress back', async ({ page }) => {
  await lesson(page, 'drinks');
  await open(page, 'settings');
  // A phone opens the share menu, which a test cannot use. The download works the same way.
  await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()]);
  const path = await file.path(), text = readFileSync(path, 'utf8');
  expect(JSON.parse(text).cards).toHaveLength(5);

  await page.getByRole('button', { name: 'Delete my progress' }).click();
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Delete everything' }).click()]);
  await open(page, 'topic/drinks');
  await expect(page.locator('.page-head')).toContainText('0 of 18');

  await open(page, 'settings');
  await page.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') });
  await expect(page.getByText('Nothing changed.')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByText('You now have 5 words')).toBeVisible();
  await page.reload();
  await open(page, 'topic/drinks');
  await expect(page.locator('.page-head')).toContainText('5 of 18');
});

test('the word card returns the focus, also after a change of language', async ({ page }) => {
  await open(page, 'topic/drinks');
  const tile = page.locator('[data-focus="word-茶"]');
  await tile.click();
  const card = page.getByRole('dialog');
  await expect(card.locator('.card-meaning')).toHaveText('tea');
  await card.getByRole('button', { name: 'Melayu' }).click();
  await expect(card.locator('.card-meaning')).toHaveText('teh');
  await card.getByRole('button', { name: '日本語' }).click();
  await expect(card.locator('.card-meaning')).toContainText('茶');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(tile).toBeFocused();
});

test('sounds play, and Back closes the word card', async ({ page, browserName }) => {
  await page.addInitScript(() => {
    const log: string[] = [], play = HTMLMediaElement.prototype.play;
    Object.assign(window, { log });
    HTMLMediaElement.prototype.play = function () {
      const add = (e: Event) => log.push(`${e.type} ${this.playbackRate}`);
      this.addEventListener('ended', add, { once: true }); this.addEventListener('error', add, { once: true });
      return play.call(this);
    };
  });
  const log = () => page.evaluate(() => (window as unknown as { log: string[] }).log);
  await open(page, 'learn');
  await open(page, 'topic/drinks');
  await page.locator('[data-focus="word-茶"]').click();
  await page.locator('dialog').getByRole('button', { name: 'Slow' }).click();
  // The test browser for Chrome has no MP3 decoder in some versions, so only Safari must finish the sound.
  if (browserName === 'webkit') await expect.poll(log).toContain('ended 0.65');
  expect((await log()).filter((x) => x.startsWith('error') && browserName === 'webkit')).toEqual([]);
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveText('Learn');
});

test('the settings change the colours and hide the Pinyin', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, 'settings');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light' }).click();
  await page.getByRole('button', { name: 'Hide' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await open(page, 'topic/drinks');
  await expect(page.locator('.word rt').first()).toBeHidden();
});

test('search finds a word from Hanzi, Pinyin, English and Malay', async ({ page }) => {
  await open(page, 'learn');
  for (const text of ['咖啡', 'kafei', 'coffee', 'kopi']) {
    await page.getByRole('searchbox').fill(text);
    await expect(page.locator('.rows li').first()).toContainText('coffee');
  }
});

test('My class checks the Pinyin and adds the word to the reviews', async ({ page }) => {
  await open(page, 'review/class');
  await page.getByLabel('Chinese').fill('火车站台');
  await page.getByLabel('Pinyin').fill('huǒ chē');
  await page.getByLabel('Meaning').fill('train platform');
  await page.getByRole('button', { name: 'Add the word' }).click();
  await expect(page.getByText('Write 4 Pinyin syllables')).toBeVisible();
  await page.getByLabel('Pinyin').fill('huǒ chē zhàn tái');
  await page.getByRole('button', { name: 'Add the word' }).click();
  await expect(page.locator('.own')).toContainText('train platform');
  await page.reload();
  await expect(page.locator('.own')).toContainText('train platform');
});

test('nothing loads from another site before you open a video', async ({ page }) => {
  const other: string[] = [];
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => { other.push(route.request().url()); return route.abort(); });
  for (const path of ['', 'learn', 'tones', 'watch', 'me', 'settings']) await open(page, path);
  expect(other.filter((u) => u.startsWith('http'))).toEqual([]);
  await open(page, 'watch');
  await page.locator('.video').first().click();
  await expect.poll(() => other.length).toBeGreaterThan(0);
  expect(new URL(other[0]!).hostname).toBe('www.youtube-nocookie.com');
});
