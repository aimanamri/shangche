import { useEffect, useRef, useState } from 'preact/hooks';
import { CONFIG } from '../config';
import { shuffle } from '../core/quiz';
import type { Grade } from '../core/srs';
import { hush, say } from '../data/audio';
import { lib, type Meaning as Text, type Word } from '../data/content';
import { answer, learnWord, newToday, useStore } from '../data/store';
import { Go, Hanzi, LangSwitch, Listen, Meaning, PageHead, Track } from '../ui/parts';
import { Question, type Kind } from '../ui/question';
import { Writer } from '../ui/wordcard';
import { Missing } from './simple';

/** A list of words with a name: a topic or an HSK level. */
export interface WordList { id: string; name: Text; words: Word[]; back: [to: string, name: string]; talk: boolean }

/** Finds the list for an address such as `lesson/drinks` or `lesson/hsk1`. */
export function wordList(id: string): WordList | null {
  const level = /^hsk([123])$/.exec(id)?.[1];
  if (level) {
    const n = Number(level) as 1 | 2 | 3;
    return { id, name: { en: `HSK ${n}` }, words: lib().hsk[n].map((w) => lib().words.get(w.zh)!), back: [`hsk/${n}`, `HSK ${n}`], talk: false };
  }
  const topic = lib().topics.find((t) => t.id === id);
  return topic ? { id, name: topic, words: topic.words, back: [`topic/${id}`, topic.en], talk: topic.talk.length > 0 } : null;
}

type Step = { word: Word; kind: Kind | 'intro' };

/** Lesson: see 5 new words, then answer questions. A wrong answer comes again at the end. */
export function Lesson({ id }: { id: string }) {
  const list = wordList(id);
  return list ? <Run key={id} list={list} /> : <Missing />;
}

function plan(list: WordList, known: (zh: string) => boolean): { steps: Step[]; fresh: boolean } {
  const open = list.words.filter((w) => !known(w.zh)).slice(0, CONFIG.lessonSize), fresh = open.length > 0;
  const words = fresh ? open : shuffle(list.words).slice(0, 8);
  const quiz = (['meaning', 'hanzi'] as const).flatMap((kind) => shuffle(words).map((word): Step => ({ word, kind })));
  return { fresh, steps: [...(fresh ? words.map((word): Step => ({ word, kind: 'intro' })) : []), ...quiz, ...(fresh ? [] : shuffle(words).slice(0, 4).map((word): Step => ({ word, kind: 'listen' })))] };
}

function Run({ list }: { list: WordList }) {
  const store = useStore();
  const [{ steps, fresh }, setPlan] = useState(() => plan(list, (zh) => store.cards.has(zh)));
  const [at, setAt] = useState(0);
  const missed = useRef(new Set<string>()), learnt = useRef<Word[]>([]);
  const step = steps[at], limit = newToday() >= store.settings.newWords;
  useEffect(() => hush, []);

  const finish = (word: Word, grade: Grade) => { learnWord(word.zh, grade); learnt.current.push(word); };
  const answered = (correct: boolean) => {
    if (!step) return;
    let rest = steps;
    if (!correct) {
      missed.current.add(step.word.zh);
      rest = [...steps, step];
      setPlan({ steps: rest, fresh });
    }
    answer(step.word.zh, correct);
    // A word is learnt after its last question, so an early exit keeps the finished words.
    if (fresh && correct && !rest.slice(at + 1).some((s) => s.word.zh === step.word.zh)) finish(step.word, missed.current.has(step.word.zh) ? 2 : 3);
    setAt(at + 1);
  };
  const known = () => {
    if (!step) return;
    finish(step.word, 4);
    setPlan({ steps: steps.filter((s, i) => i < at || s.word.zh !== step.word.zh), fresh });
  };
  const again = () => { missed.current.clear(); learnt.current = []; setPlan(plan(list, (zh) => store.cards.has(zh))); setAt(0); };

  if (!step) {
    const left = list.words.filter((w) => !store.cards.has(w.zh)).length;
    return (
      <div class="content focus">
        <PageHead title={fresh ? 'Lesson complete' : 'Practice complete'} back={list.back} />
        {fresh ? <p>{learnt.current.length} new words are in your reviews now.</p> : <p>{missed.current.size ? `${missed.current.size} words need more practice.` : 'All answers were correct.'}</p>}
        <ul class="done-words">{(learnt.current.length ? learnt.current : [...missed.current].map((zh) => lib().words.get(zh)!)).map((w) => <li key={w.zh}><Hanzi zh={w.zh} py={w.py} /><Meaning of={w} /></li>)}</ul>
        {limit && left > 0 && <p class="notice">You learnt {newToday()} new words today. That is your limit from Settings. More words today make more reviews tomorrow.</p>}
        <div class="stack">
          {left > 0 ? <button type="button" class="start" onClick={again}>Next {Math.min(left, CONFIG.lessonSize)} words</button> : <button type="button" class="start" onClick={again}>Practise again</button>}
          {list.talk && <Go to={`talk/${list.id}`} class="secondary">Practise the conversation</Go>}
          <Go to="" class="secondary">Back to the line</Go>
        </div>
      </div>
    );
  }
  return (
    <div class="content focus">
      <PageHead title={<Meaning of={list.name} />} back={list.back}><LangSwitch /></PageHead>
      <Track part={at / steps.length} label={`Step ${at + 1} of ${steps.length}`} />
      {step.kind === 'intro'
        ? <Intro key={step.word.zh} word={step.word} onNext={() => setAt(at + 1)} onKnown={known} />
        : <Question key={at} word={step.word} kind={step.kind} pool={list.words} onAnswer={answered} />}
    </div>
  );
}

function Intro({ word, onNext, onKnown }: { word: Word; onNext: () => void; onKnown: () => void }) {
  useEffect(() => { void say(word.zh).catch(() => undefined); }, []);
  return (
    <div class="intro">
      <p class={`intro-word ${word.zh.length > 3 ? 'long' : ''}`}><Hanzi zh={word.zh} py={word.py} /></p>
      <p class="card-meaning"><Meaning of={word} /></p>
      <div class="card-actions"><Listen zh={word.zh} text="Listen" /><Listen zh={word.zh} slow text="Slow" class="quiet" /></div>
      {word.note && <p class="note">{word.note}</p>}
      {!word.phrase && <Writer zh={word.zh} />}
      <div class="stack"><button type="button" class="start" onClick={onNext}>Next</button><button type="button" class="secondary" onClick={onKnown}>I know this word</button></div>
    </div>
  );
}
