import { useState } from 'preact/hooks';
import { CONFIG } from '../config';
import { shuffle } from '../core/quiz';
import { lib, type Word } from '../data/content';
import { answer, setMark, useStore } from '../data/store';
import { Go, Hanzi, LangSwitch, Meaning, PageHead, Track } from '../ui/parts';
import { Question, type Kind } from '../ui/question';
import { Missing } from './simple';

/** Practice check for one HSK level. It is not an official test, and the screen says so. */
export function Check({ level }: { level: string }) {
  return /^[123]$/.test(level) ? <Run key={level} level={Number(level) as 1 | 2 | 3} /> : <Missing />;
}

function Run({ level }: { level: 1 | 2 | 3 }) {
  const { marks } = useStore(), words = lib().hsk[level].map((w) => lib().words.get(w.zh)!);
  const make = () => shuffle(words).slice(0, CONFIG.testSize).map((word, i) => ({ word, kind: (['meaning', 'listen', 'hanzi'] as Kind[])[i % 3]! }));
  const [steps, setSteps] = useState(make), [at, setAt] = useState(-1), [wrong, setWrong] = useState<Word[]>([]);
  const start = () => { setSteps(make()); setWrong([]); setAt(0); };
  const need = Math.ceil(CONFIG.testSize * CONFIG.testPass), right = CONFIG.testSize - wrong.length, step = steps[at];
  const answered = (correct: boolean) => {
    const miss = correct ? wrong : [...wrong, step!.word];
    answer(step!.word.zh, correct);
    setWrong(miss);
    setAt(at + 1);
    if (at + 1 === steps.length && steps.length - miss.length >= need) setMark(`test:${level}`);
  };
  if (step) {
    return (
      <div class="content focus">
        <PageHead title={`HSK ${level} practice check`} back={['learn', 'Learn']}><LangSwitch /></PageHead>
        <Track part={at / steps.length} label={`Question ${at + 1} of ${steps.length}`} />
        <Question key={at} word={step.word} kind={step.kind} pool={words} onAnswer={answered} />
      </div>
    );
  }
  return (
    <div class="content focus">
      <PageHead title={`HSK ${level} practice check`} back={['learn', 'Learn']} />
      {at < 0 ? (
        <>
          <p>{CONFIG.testSize} questions: read a word, hear a word, and find a word. You pass with {need} correct answers.</p>
          <p class="notice">This is a practice check from this app. It is not an official HSK test, and the real test has other types of questions.</p>
          {marks[`test:${level}`] && <p>You passed this check on {new Date(marks[`test:${level}`]!).toLocaleDateString('en-GB', { dateStyle: 'long' })}.</p>}
        </>
      ) : (
        <>
          <p class="score">{right} of {steps.length}</p>
          <p>{right >= need ? `You passed. You know most of the HSK ${level} words in this check.` : `You need ${need} to pass. Learn the words below and try again.`}</p>
          {wrong.length > 0 && <ul class="done-words">{wrong.map((w, i) => <li key={i}><Hanzi zh={w.zh} py={w.py} /><Meaning of={w} /></li>)}</ul>}
        </>
      )}
      <div class="stack"><button type="button" class="start" onClick={start}>{at < 0 ? 'Start the check' : 'Try again'}</button><Go to={`hsk/${level}`} class="secondary">Open the HSK {level} list</Go></div>
    </div>
  );
}
