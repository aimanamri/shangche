import { useEffect, useRef, useState } from 'preact/hooks';
import { CONFIG } from '../config';
import { isWeekend } from '../core/day';
import { hereIndex, stops } from '../core/line';
import { lib } from '../data/content';
import { currentStreak, daysWithoutBackup, dayTotals, dueCards, goalToday, today, useStore } from '../data/store';
import { installed, onIos } from '../ui/install';
import { LineMap } from '../ui/linemap';
import { Go, Hanzi, Icon, LangSwitch, Meaning, Track } from '../ui/parts';
import { calm, Scene } from '../ui/scene';
import { openWord, WordTile } from '../ui/wordcard';

let last: string | null = null;

/** First screen: the station, the goal of today, the words and the line. */
export function Today() {
  const s = useStore(), { topics, slang } = lib();
  const line = stops(topics, (zh) => s.cards.has(zh), (m) => m in s.marks), here = hereIndex(line);
  const [current, setCurrent] = useState(() => Math.max(0, last ? line.findIndex((x) => x.id === last) : here));
  const [arrival, setArrival] = useState(0);
  const sign = useRef<HTMLElement>(null);
  const stop = line[current]!, before = line[current - 1], after = line[current + 1];
  const go = (index: number) => {
    if (!line[index]) return;
    last = line[index].id;
    setCurrent(index);
    setArrival((n) => n + 1);
    scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  };
  useEffect(() => {
    const node = sign.current;
    if (!arrival || !node) return;
    node.classList.remove('flip');
    void node.offsetWidth;
    node.classList.add('flip');
  }, [arrival]);

  const days = dayTotals(), run = currentStreak(days), day = today(), goal = goalToday();
  const minutes = Math.floor((days.get(day)?.sec ?? 0) / 60), cards = dueCards().length;
  const complete = stop.done >= stop.total;
  const status = complete ? 'Complete' : stop.check ? 'Not passed yet' : `${stop.done} of ${stop.total} words learnt`;
  const action = stop.check ? 'Start the check' : complete ? 'Practise again' : stop.done ? 'Continue the lesson' : 'Start the lesson';
  const number = Math.floor(Date.parse(`${day}T12:00:00Z`) / 86_400_000), local = slang.filter((x) => x.group === 'local'), word = local[number % local.length]!;
  const backup = daysWithoutBackup();
  const neighbour = (x: typeof before, text: string, index: number) => (
    <button type="button" disabled={!x} aria-label={x && `${text}: ${x.en}`} onClick={() => go(index)}>{x && <Meaning of={x} />}</button>
  );
  return (
    <>
      <Scene arrival={arrival}>
        <p class="brand"><span class="zh" lang="zh-Hans">上车</span> Shangche</p>
        <a class="streak" href="#/me" aria-label={`Streak: ${run.current} days`}><Icon name="flame" /><span>{run.current} {run.current === 1 ? 'day' : 'days'}</span></a>
      </Scene>
      <div class="content today-grid">
        <section class="station" aria-labelledby="station-name" ref={sign}>
          <div class="station-main">
            <h1 id="station-name"><Hanzi zh={stop.zh} py={stop.py} /></h1>
            <div><p><Meaning of={stop} /></p><p class="count">{status}</p></div>
          </div>
          <div class="platform">{neighbour(before, 'Previous station', current - 1)}<span class="dot" />{neighbour(after, 'Next station', current + 1)}</div>
          <Go to={stop.check ? `check/${stop.check}` : `lesson/${stop.id}`}>{action}</Go>
        </section>

        <section class="today" aria-labelledby="today-title">
          <div class="goal-row"><h2 id="today-title">{isWeekend(day) ? 'Weekend goal' : 'Weekday goal'}</h2><p>{minutes} of {goal} min</p></div>
          <Track part={minutes / goal} label={`${minutes} of ${goal} minutes complete`} />
          {minutes >= goal && <p>Your goal for today is complete.</p>}
          <div class="due">
            <p>{cards ? `${cards} ${cards === 1 ? 'card' : 'cards'} to review` : s.cards.size ? 'No cards to review now' : 'Your first lesson makes your first cards'}</p>
            {cards > 0 && <Go to="review" class="secondary">Review now</Go>}
          </div>
          {onIos() && !installed() && <p class="notice">Put the app on your Home Screen before you start. Safari can delete the progress of a page after 7 days without a visit. <a href="#/settings">See the steps in Settings</a></p>}
          {backup !== null && backup >= CONFIG.backupEvery && <p class="notice">Your last backup is {backup} days old. <a href="#/settings">Save a backup</a></p>}
        </section>

        <section class="words" aria-labelledby="words-title">
          <div class="goal-row"><h2 id="words-title">At this station</h2>{stop.topic && <a href={`#/topic/${stop.id}`}>All words and the conversation</a>}</div>
          {stop.topic
            ? <ul key={stop.id}>{stop.topic.words.map((w) => <li key={w.zh}><WordTile word={w} /></li>)}</ul>
            : <p class="empty">A check has {CONFIG.testSize} questions about HSK {stop.check}. It shows what you know. It is not an official test.</p>}
          <LangSwitch />
        </section>

        <section class="line" aria-labelledby="line-title">
          <h2 id="line-title">Your line</h2>
          <p class="line-help">Tap a station and the train takes you there.</p>
          <LineMap line={line} here={here} current={current} onPick={go} />
        </section>

        <section class="slang" aria-labelledby="slang-title">
          <h2 id="slang-title">Heard in Malaysia and Singapore</h2>
          <button type="button" class="row" data-focus="slang-today" onClick={() => openWord(word)}><Hanzi zh={word.zh} py={word.py} /><Meaning of={word} /></button>
          <p>{word.from}</p>
          <p><a href="#/slang/local">See all slang</a></p>
        </section>
      </div>
    </>
  );
}
