import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { choices } from '../core/quiz';
import type { Word } from '../data/content';
import { say } from '../data/audio';
import { useStore } from '../data/store';
import { Hanzi, Icon, Listen, Meaning, meaningOf } from './parts';

/** Kinds of questions about one word. */
export type Kind = 'meaning' | 'hanzi' | 'listen';

/** Buttons with one correct answer. The number keys 1 to 9 work too. */
export function Options<T>({ items, right, label, render, onAnswer, after }: { items: T[]; right: T; label: string; render: (item: T) => ComponentChildren; onAnswer: (correct: boolean) => void; after?: ComponentChildren }) {
  const [picked, setPicked] = useState<T | null>(null);
  const pick = (item: T) => { if (picked === null) setPicked(item); };
  const next = () => { if (picked !== null) onAnswer(picked === right); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, dialog')) return;
      const item = items[Number(e.key) - 1];
      if (item !== undefined) pick(item);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  return (
    <>
      <div class="options" role="group" aria-label={label}>
        {items.map((item, i) => (
          <button key={i} type="button" class={picked === null ? '' : item === right ? 'right' : item === picked ? 'wrong' : 'off'} aria-disabled={picked !== null} onClick={() => pick(item)}>
            {render(item)}{picked !== null && item === right && <Icon name="done" />}
          </button>
        ))}
      </div>
      <div class="verdict" role="status">
        {picked !== null && <><p>{picked === right ? 'Correct.' : 'Not this time. The yellow one is correct.'}</p>{after}</>}
      </div>
      <button type="button" class="start next" disabled={picked === null} onClick={next}>Next</button>
    </>
  );
}

/** One question about a word: read it, find it, or hear it. */
export function Question({ word, kind, pool, onAnswer }: { word: Word; kind: Kind; pool: Word[]; onAnswer: (correct: boolean) => void }) {
  const { lang } = useStore().settings;
  // A sentence between single words gives the answer away, so all answers have the same type.
  const same = pool.filter((w) => !w.phrase === !word.phrase);
  const [items] = useState(() => choices(word, same.length >= 4 ? same : pool, (w) => (kind === 'hanzi' ? w.zh : meaningOf(w, lang).toLowerCase())));
  useEffect(() => { if (kind !== 'hanzi') void say(word.zh).catch(() => undefined); }, []);
  return (
    <div class="question">
      <p class="ask">{kind === 'meaning' ? 'What does this mean?' : kind === 'hanzi' ? 'How do you write this?' : 'What do you hear?'}</p>
      <div class="prompt">
        {kind === 'meaning' && <><Hanzi zh={word.zh} py={word.py} /><Listen zh={word.zh} class="round" /></>}
        {kind === 'hanzi' && <Meaning of={word} class="big" />}
        {kind === 'listen' && <><Listen zh={word.zh} text="Listen again" /><Listen zh={word.zh} slow text="Slow" class="quiet" /></>}
      </div>
      <Options items={items} right={word} label="Answers" onAnswer={onAnswer}
        render={(w) => (kind === 'hanzi' ? <Hanzi zh={w.zh} py={w.py} hide /> : <Meaning of={w} />)}
        after={<p class="answer"><Hanzi zh={word.zh} py={word.py} /> <Meaning of={word} /></p>} />
    </div>
  );
}
