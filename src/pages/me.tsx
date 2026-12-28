import { useEffect, useState } from 'preact/hooks';
import { CITIES } from '../config';
import { addDays, monthOf } from '../core/day';
import { badges, levelOf } from '../core/progress';
import { recap, type Recap } from '../core/recap';
import { lib } from '../data/content';
import { allPoints, currentStreak, dayTotals, goalToday, today, useStore } from '../data/store';
import { Go, Hanzi, Icon, Meaning, PageHead, Track } from '../ui/parts';
import { saveFile, storyImage, type Story } from '../ui/recapimage';
import { Strip } from '../ui/scene';
import { Missing } from './simple';

const monthName = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });

/** Level, streak, study time, stamps and the monthly recap. */
export function Me() {
  const s = useStore(), days = dayTotals(), run = currentStreak(days), now = today();
  const points = allPoints(days), level = levelOf(points), next = CITIES[level.level];
  const week = Array.from({ length: 14 }, (_, i) => addDays(now, i - 13));
  const max = Math.max(goalToday(), ...week.map((d) => (days.get(d)?.sec ?? 0) / 60));
  const totalMin = Math.round([...days.values()].reduce((n, d) => n + d.sec, 0) / 60);
  const stamps = badges({
    longest: run.longest, words: s.cards.size, minutes: totalMin,
    toneRight: [...days.values()].reduce((n, d) => n + [0, 2, 4, 6].reduce((m, i) => m + (d.tones[i] ?? 0), 0), 0),
    topics: lib().topics.filter((t) => t.words.every((w) => s.cards.has(w.zh))).length,
    talks: [...days.values()].reduce((n, d) => n + d.talks, 0), tests: ['1', '2', '3'].filter((n) => s.marks[`test:${n}`]).length,
  });
  const months = [...new Set([monthOf(now), ...[...days.keys()].map(monthOf)])].sort().reverse().slice(0, 12);
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title="Me"><p class="links"><a href="#/settings">Settings</a><a href="#/about">About</a></p></PageHead>
        <section class="ticket">
          <p class="soft">Level {level.level} of {CITIES.length}, on the way from Kuala Lumpur to Beijing</p>
          <h2><Hanzi zh={level.city.zh} py={level.city.py} /><Meaning of={level.city} /></h2>
          {level.to !== null && next ? <><Track part={(points - level.from) / (level.to - level.from)} label={`${points} of ${level.to} points`} /><p>{level.to - points} points to {next.en}</p></> : <p>You are in Beijing. This is the last station.</p>}
          <p class="soft">{points} points in total</p>
        </section>
        <section>
          <h2>Streak</h2>
          <dl class="facts"><div><dt>Now</dt><dd>{run.current}</dd></div><div><dt>Longest</dt><dd>{run.longest}</dd></div><div><dt>Rest days left</dt><dd>{run.rest}</dd></div><div><dt>Words learnt</dt><dd>{s.cards.size}</dd></div></dl>
          <p class="soft">A day counts when your goal is complete. You earn one rest day for every 7 days, and you can keep 2. A day ends at 03:00.</p>
        </section>
        <section>
          <h2>Last 14 days</h2>
          <ol class="bars" aria-label="Study minutes for each day">{week.map((d) => {
            const t = days.get(d), min = Math.round((t?.sec ?? 0) / 60);
            return <li key={d} class={t?.done ? 'done' : run.rested.has(d) ? 'rest' : ''}><span class="bar" style={{ height: `${Math.max(2, (100 * min) / max)}%` }} /><span class="value">{min || ''}</span><span class="day">{dayName(d).slice(0, 2)}</span><span class="sr">{min} minutes{t?.done ? ', goal complete' : run.rested.has(d) ? ', rest day' : ''}</span></li>;
          })}</ol>
          <p class="soft">Yellow days reached the goal. Striped days are rest days.</p>
        </section>
        <section>
          <h2>Monthly recap</h2>
          <div class="chips">{months.map((m) => <a key={m} href={`#/recap/${m}`}>{monthName(m)}</a>)}</div>
        </section>
        <section>
          <h2>Station stamps</h2>
          <ul class="stamps">{stamps.map((b) => <li key={b.id} class={b.have >= b.need ? 'got' : ''}><span class="stamp"><Icon name={b.icon} /></span><b>{b.name}</b><span>{b.how}</span>{b.have < b.need && <span class="soft">{b.have} of {b.need}</span>}</li>)}</ul>
        </section>
      </div>
    </>
  );
}

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
function stories(r: Recap): Story[] {
  const word = r.hardest && lib().words.get(r.hardest.zh);
  const compare = r.before ? (r.minutes >= r.before ? `${r.minutes - r.before} minutes more than the month before.` : `${r.before - r.minutes} minutes less than the month before.`) : 'This is your first month with data.';
  return [
    { title: 'You studied for', big: r.minutes >= 120 ? `${(r.minutes / 60).toFixed(1)} h` : `${r.minutes} min`, text: compare },
    { title: 'New words', big: String(r.newWords), text: r.correct === null ? 'Do a review to see your results here.' : `You answered ${r.reviews} questions, and ${r.correct}% were correct.` },
    { title: 'Longest streak this month', big: `${r.longest} ${r.longest === 1 ? 'day' : 'days'}`, text: `You reached your goal on ${r.daysDone} ${r.daysDone === 1 ? 'day' : 'days'}.` },
    ...(r.hardest ? [{ title: 'Your most difficult word', big: r.hardest.zh, text: `${word ? `${word.py}, ${word.en}. ` : ''}You missed it ${r.hardest.times} ${r.hardest.times === 1 ? 'time' : 'times'}.` }] : []),
    ...(r.weakestTone ? [{ title: 'The tone to practise', big: `Tone ${r.weakestTone.tone}`, text: `You heard it correctly ${r.weakestTone.correct}% of the time.` }] : []),
    ...(r.bestHour !== null ? [{ title: 'You study most at', big: hour(r.bestHour), text: `Between ${hour(r.bestHour)} and ${hour((r.bestHour + 1) % 24)}.` }] : []),
  ];
}

/** Monthly recap: large cards, one after the other. */
export function RecapPage({ month }: { month: string }) {
  useStore();
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(month), [at, setAt] = useState(0), [note, setNote] = useState('');
  const data = valid ? recap(month, dayTotals()) : null, cards = data ? stories(data) : [], story = cards[Math.min(at, cards.length - 1)];
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') setAt((n) => Math.min(cards.length - 1, n + 1)); if (e.key === 'ArrowLeft') setAt((n) => Math.max(0, n - 1)); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [cards.length]);
  if (!data || !story) return <Missing />;
  const save = async () => {
    try {
      await saveFile(new File([await storyImage(story, monthName(month))], `shangche-${month}-${at + 1}.png`, { type: 'image/png' }));
      setNote('');
    } catch { setNote('The picture did not save. Try again.'); }
  };
  if (!data.minutes && !data.reviews) return <div class="content focus"><PageHead title={monthName(month)} back={['me', 'Me']} /><p>There is no study time in this month yet. Study for one minute and come back.</p><Go to="">Go to the line</Go></div>;
  return (
    <div class="content focus">
      <PageHead title={`Your ${monthName(month)}`} back={['me', 'Me']} />
      <article class="story" key={at} aria-live="polite">
        <div class="story-parts" aria-hidden="true">{cards.map((_, i) => <span key={i} class={i <= at ? 'on' : ''} />)}</div>
        <h2>{story.title}</h2><p class="story-big" lang={/[\u3400-\u9fff]/.test(story.big) ? 'zh-Hans' : undefined}>{story.big}</p><p>{story.text}</p>
        {at === 0 && <div class="story-bars" aria-hidden="true">{data.daily.map((n, i) => <span key={i} style={{ height: `${(100 * n) / Math.max(1, ...data.daily)}%` }} />)}</div>}
        <Strip />
      </article>
      <div class="buttons"><button type="button" class="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>Previous</button><button type="button" class="secondary" disabled={at === cards.length - 1} onClick={() => setAt(at + 1)}>Next</button><button type="button" class="quiet" onClick={save}>Save as a picture</button></div>
      <p role="status">{note}</p>
      <p class="soft">The app makes this recap on your device. Nobody else can see it.</p>
    </div>
  );
}
