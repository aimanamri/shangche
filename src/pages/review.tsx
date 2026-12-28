import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { matches, pairs, splitTone } from '../core/pinyin';
import { shuffle } from '../core/quiz';
import type { Grade } from '../core/srs';
import { audioIndex, hush, say, saySyllable } from '../data/audio';
import { lib, type Word } from '../data/content';
import { addCustomWord, addToDay, answer, dueCards, removeCustomWord, reviewWord, useStore } from '../data/store';
import { CONFIG } from '../config';
import { Go, Hanzi, Icon, LangSwitch, Listen, Meaning, Segmented } from '../ui/parts';
import { Options, Question } from '../ui/question';
import { Pitch } from './tones';
import { WordRow } from './learn';

const MODES = [['cards', 'Cards'], ['listen', 'Listening'], ['tones', 'Tones'], ['type', 'Typing'], ['class', 'My class']] as const;
type Mode = (typeof MODES)[number][0];

/** Review screen with five modes. */
export function Review({ mode }: { mode: string }) {
  const now: Mode = MODES.find(([m]) => m === mode)?.[0] ?? 'cards', count = dueCards().length;
  useStore();
  useEffect(() => hush, [now]);
  return (
    <div class="content focus review">
      <header class="review-head"><h1>Review</h1><p>{count} {count === 1 ? 'card' : 'cards'} left today</p></header>
      <div class="scroll"><Segmented label="Kind of review" value={now} options={MODES} onPick={(m) => { location.hash = `/review/${m}`; }} /></div>
      {now === 'cards' ? <Cards /> : now === 'listen' ? <Listening /> : now === 'tones' ? <ToneQuiz /> : now === 'type' ? <TypeQuiz /> : <MyClass />}
    </div>
  );
}

/** Words for a quiz: your own words, or the first stations when you have only a few. */
function pool(cards: Map<string, unknown>): Word[] {
  const own = [...cards.keys()].map((zh) => lib().words.get(zh)).filter((w) => w !== undefined);
  return own.length >= 8 ? own : [...own, ...lib().topics.slice(1, 3).flatMap((t) => t.words).filter((w) => !cards.has(w.zh))];
}

/** Flashcards: a train ticket that you turn. */
function Cards() {
  const { cards } = useStore(), [turned, setTurned] = useState(false), [done, setDone] = useState(0);
  const ticket = useRef<HTMLButtonElement>(null), first = useRef<HTMLButtonElement>(null);
  const card = dueCards()[0], word = card && lib().words.get(card.id);
  const turn = () => {
    if (!word || turned) return;
    setTurned(true);
    void say(word.zh).catch(() => undefined);
    requestAnimationFrame(() => first.current?.focus({ preventScroll: true }));
  };
  const grade = (g: Grade) => { if (!word) return; reviewWord(word.zh, g); setTurned(false); setDone(done + 1); requestAnimationFrame(() => ticket.current?.focus({ preventScroll: true })); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (turned && ['1', '2', '3', '4'].includes(e.key) && !e.metaKey && !e.ctrlKey) grade(Number(e.key) as Grade); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  if (!word) {
    const next = [...cards.values()].map((c) => c.dueAt.getTime()).sort((a, b) => a - b)[0];
    return (
      <Empty title={done ? `You reviewed ${done} ${done === 1 ? 'card' : 'cards'}` : cards.size ? 'No cards to review now' : 'You have no cards yet'}>
        <p>{next ? `The next card comes ${when(next)}.` : 'Learn 5 words at a station. They come back here when it is time to repeat them.'}</p>
        <Go to="">{cards.size ? 'Learn new words' : 'Go to the first station'}</Go>
      </Empty>
    );
  }
  return (
    <>
      <LangSwitch />
      <button type="button" ref={ticket} class={`flash ${turned ? 'turned' : ''} ${word.zh.length > 4 ? 'long' : ''}`} aria-label={turned ? undefined : `Show the answer for ${word.zh}`} onClick={turn}>
        <Hanzi zh={word.zh} py={word.py} hide={!turned} />
        {turned ? <Meaning of={word} class="flash-meaning" /> : <span class="flash-help">Say it, then tap to check</span>}
      </button>
      <Listen key={word.zh} zh={word.zh} text="Listen" />
      <div class="rate" role="group" aria-label="How well did you know it?">
        {(['Again', 'Hard', 'Good', 'Easy'] as const).map((text, i) => <button key={text} ref={i === 2 ? first : undefined} type="button" class={`rate-${i}`} disabled={!turned} onClick={() => grade((i + 1) as Grade)}>{text}</button>)}
      </div>
    </>
  );
}
function when(time: number): string {
  const min = Math.max(1, Math.round((time - Date.now()) / 60_000));
  return min < 60 ? `in ${min} min` : min < 1440 ? `in ${Math.round(min / 60)} h` : `in ${Math.round(min / 1440)} days`;
}
const Empty = ({ title, children }: { title: string; children: ComponentChildren }) => <div class="empty-box"><h2>{title}</h2>{children}</div>;

/** Hear a word and pick its meaning. */
function Listening() {
  const { cards } = useStore(), [words] = useState(() => pool(cards)), [n, setN] = useState(0);
  const [order] = useState(() => shuffle(words)), word = order[n % order.length]!;
  return <><LangSwitch /><Question key={n} word={word} kind="listen" pool={words} onAnswer={(ok) => { answer(word.zh, ok); setN(n + 1); }} /></>;
}

/** Hear one syllable and pick its tone. The recap uses these answers. */
function ToneQuiz() {
  const [keys, setKeys] = useState<string[]>([]), [n, setN] = useState(0), [failed, setFailed] = useState(false);
  useEffect(() => { void audioIndex().then((i) => setKeys(shuffle(Object.entries(i.s).filter(([, c]) => c[0] === 'core').map(([k]) => k))), () => setFailed(true)); }, []);
  const key = keys[n % Math.max(1, keys.length)], play = () => { if (key) void saySyllable(key).then(() => setFailed(false), () => setFailed(true)); };
  useEffect(play, [key]);
  if (!key) return <p>{failed ? 'The sounds did not load. Check your connection.' : 'Loading the sounds'}</p>;
  const right = Number(key.slice(-1));
  return (
    <div class="question">
      <p class="ask">Which tone do you hear?</p>
      <div class="prompt"><button type="button" class="listen" onClick={play}><Icon name="sound" />Listen again</button>{failed && <p class="soft">No sound. Tap the button to try again.</p>}</div>
      <Options key={n} items={[1, 2, 3, 4]} right={right} label="Tones" render={(t) => <><Pitch tone={t} /><span>Tone {t}</span></>}
        onAnswer={(ok) => { addToDay({ tone: { tone: right, right: ok }, points: ok ? CONFIG.points.review : 0 }); setN(n + 1); }} />
    </div>
  );
}

/** See a meaning and type the word. Pinyin without tones is also correct. */
function TypeQuiz() {
  const { cards } = useStore(), [order] = useState(() => shuffle(pool(cards).filter((w) => !w.phrase))), [n, setN] = useState(0);
  const [text, setText] = useState(''), [state, setState] = useState<'open' | 'right' | 'wrong'>('open'), input = useRef<HTMLInputElement>(null);
  const word = order[n % order.length]!;
  const check = (e: Event) => {
    e.preventDefault();
    if (state !== 'open') { setText(''); setState('open'); setN(n + 1); input.current?.focus(); return; }
    if (!text.trim()) return;
    const ok = matches(text, word.zh, word.py);
    answer(word.zh, ok);
    setState(ok ? 'right' : 'wrong');
    void say(word.zh).catch(() => undefined);
  };
  return (
    <form class="question" onSubmit={check}>
      <LangSwitch />
      <p class="ask">Type this word in Chinese or in Pinyin</p>
      <div class="prompt"><Meaning of={word} class="big" /></div>
      <label class="field">Your answer<input ref={input} type="text" value={text} readOnly={state !== 'open'} autocomplete="off" autocapitalize="off" spellcheck={false} onInput={(e) => setText(e.currentTarget.value)} /></label>
      <div class="verdict" role="status">{state !== 'open' && <><p>{state === 'right' ? 'Correct.' : 'Not this time.'}</p><p class="answer"><Hanzi zh={word.zh} py={word.py} /></p>{state === 'right' && <p class="soft">Tones: {pairs(word.zh, word.py).filter(([, s]) => s).map(([, s]) => splitTone(s).tone).map((t) => (t === 5 ? 'light' : t)).join(', ')}</p>}</>}</div>
      <button type="submit" class="start">{state === 'open' ? 'Check' : 'Next'}</button>
    </form>
  );
}

/** Your own words, for example from a class. */
function MyClass() {
  const { custom } = useStore(), [zh, setZh] = useState(''), [py, setPy] = useState(''), [en, setEn] = useState(''), [note, setNote] = useState('');
  const known = lib().words.get(zh.trim());
  const add = (e: Event) => {
    e.preventDefault();
    const w = { zh: zh.trim(), py: (py.trim() || known?.py || '').replace(/\s+/g, ' '), en: en.trim() || known?.en || '' };
    const need = pairs(w.zh, w.py).filter(([c]) => /[\u3400-\u9fff0-9]/.test(c)).length;
    if (!need) { setNote('Write the word with Chinese characters.'); return; }
    if (!w.en) { setNote('Write the meaning.'); return; }
    if (w.py.split(' ').filter(Boolean).length !== need) { setNote(`Write ${need} Pinyin ${need === 1 ? 'syllable' : 'syllables'}, with a space between them. Example: kā fēi`); return; }
    addCustomWord(w);
    setZh(''); setPy(''); setEn('');
    setNote(`${w.zh} is in your reviews now.`);
  };
  return (
    <>
      <p>Add the words from your lessons. They go into your reviews with all other words.</p>
      <form class="form" onSubmit={add}>
        <label class="field">Chinese<input type="text" lang="zh-Hans" maxLength={40} value={zh} onInput={(e) => setZh(e.currentTarget.value)} /></label>
        <label class="field">Pinyin<input type="text" maxLength={120} value={py} placeholder={known?.py} autocapitalize="off" spellcheck={false} onInput={(e) => setPy(e.currentTarget.value)} /></label>
        <label class="field">Meaning<input type="text" maxLength={200} value={en} placeholder={known?.en} onInput={(e) => setEn(e.currentTarget.value)} /></label>
        <button type="submit" class="start">Add the word</button>
        <p role="status">{note}</p>
      </form>
      {custom.length > 0 && <ul class="rows">{[...custom].reverse().map((w) => { const word = lib().words.get(w.zh); return word && <div class="own" key={w.zh}><WordRow word={word} /><button type="button" class="quiet" aria-label={`Remove ${w.zh}`} onClick={() => removeCustomWord(w.zh)}>Remove</button></div>; })}</ul>}
      {!custom.length && <p class="soft">You have no words here yet. When the app already knows a word, it fills in the Pinyin and the meaning.</p>}
    </>
  );
}
