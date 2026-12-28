import HanziWriter from 'hanzi-writer';
import { useEffect, useRef, useState } from 'preact/hooks';
import { characters } from '../core/pinyin';
import { hasRecording } from '../data/audio';
import { lib, strokesOf, type Slang, type Word } from '../data/content';
import { useStore } from '../data/store';
import { Hanzi, LangSwitch, Listen, Meaning, Recorder, Sheet } from './parts';
import { calm } from './scene';

let show: (word: Word) => void = () => undefined;
/** Opens the word card from any screen. */
export const openWord = (word: Word): void => show(word);

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Box that writes one character, stroke by stroke. You can also trace it. */
export function Writer({ zh }: { zh: string }) {
  const chars = characters(zh);
  const [index, setIndex] = useState(0), [help, setHelp] = useState('');
  const pad = useRef<HTMLDivElement>(null), writer = useRef<HanziWriter | null>(null);
  const { settings } = useStore(), theme = document.documentElement.dataset.theme;
  const char = chars[Math.min(index, chars.length - 1)];

  const animate = () => {
    setHelp('Watch the stroke order.');
    writer.current?.cancelQuiz();
    void writer.current?.hideCharacter({ duration: 0 });
    void writer.current?.animateCharacter({ onComplete: ({ canceled }) => { if (!canceled) setHelp('Now try to write it.'); } });
  };
  const trace = () => {
    setHelp('Draw each stroke with your finger or mouse.');
    void writer.current?.quiz({
      onMistake: () => setHelp('Not that one. A hint shows after three tries.'),
      onCorrectStroke: (d) => setHelp(d.strokesRemaining ? `Correct. ${d.strokesRemaining} left.` : 'Correct.'),
      onComplete: (d) => setHelp(d.totalMistakes ? `Done, with ${d.totalMistakes} wrong strokes.` : 'Done, with no mistakes.'),
    });
  };
  useEffect(() => setIndex(0), [zh]);
  useEffect(() => {
    let active = true;
    const box = pad.current;
    if (!box || !char) return undefined;
    void strokesOf(char).then((data) => {
      if (!active) return;
      box.replaceChildren();
      writer.current = null;
      if (!data) { setHelp('There is no stroke order for this character.'); return; }
      const size = Math.min(220, box.clientWidth || 220);
      // Hanzi Writer cannot read color-mix(), so these variables must be plain colours.
      writer.current = HanziWriter.create(box, char, {
        width: size, height: size, padding: 10, charDataLoader: () => data,
        strokeColor: css('--stroke'), outlineColor: css('--stroke-outline'), highlightColor: css('--stroke-hint'), drawingColor: css('--stroke'),
        strokeAnimationSpeed: 1.4, delayBetweenStrokes: 180, drawingWidth: 18, showCharacter: calm(),
      });
      if (calm()) setHelp('Press “Show strokes” to watch the order.');
      else animate();
    }, () => { if (active) setHelp('The stroke order did not load. Check your connection.'); });
    return () => { active = false; writer.current?.cancelQuiz(); };
  }, [char, theme, settings.theme]);

  if (!char) return null;
  return (
    <div class="writer">
      <div class="pad" ref={pad} role="img" aria-label={`Stroke order of ${char}`} />
      <div class="writer-side">
        {chars.length > 1 && (
          <div class="char-picker" role="group" aria-label="Character">
            {chars.map((c, i) => <button key={i} type="button" lang="zh-Hans" aria-pressed={i === index} onClick={() => setIndex(i)}>{c}</button>)}
          </div>
        )}
        <p class="pad-help" aria-live="polite">{help}</p>
        <div class="writer-buttons">
          <button type="button" class="quiet" onClick={animate}>Show strokes</button>
          <button type="button" class="quiet" onClick={trace}>Write it</button>
        </div>
      </div>
    </div>
  );
}

const TONES: Record<string, string> = { neutral: 'Normal word', casual: 'Casual: use it with friends', polite: 'Polite word', teasing: 'Teasing: use it with close friends only', careful: 'Be careful with this word' };

/** All details of one word: meaning, sound, stroke order and notes. */
export function WordDetails({ word }: { word: Word }) {
  const [recorded, setRecorded] = useState(true);
  useEffect(() => { void hasRecording(word.zh).then(setRecorded, () => setRecorded(false)); }, [word.zh]);
  const slang = lib().slang.find((s) => s.zh === word.zh) as Slang | undefined;
  return (
    <>
      <div class="card-head"><h2 class={word.zh.length > 3 ? 'long' : ''}><Hanzi zh={word.zh} py={word.py} /></h2><p class="card-meaning"><Meaning of={word} /></p></div>
      <LangSwitch />
      <div class="card-actions"><Listen zh={word.zh} text="Listen" /><Listen zh={word.zh} slow text="Slow" class="quiet" /></div>
      <p class="soft">
        {word.custom ? 'From My class' : word.phrase ? 'Phrase' : word.hsk ? `HSK ${word.hsk}` : 'Daily word, not in HSK 1 to 3'}.
        {!recorded && ' This one uses the voice of your device.'}
      </p>
      <Writer zh={word.zh} />
      <Recorder zh={word.zh} />
      {word.note && <div class="note"><h3>Good to know</h3><p>{word.note}</p></div>}
      {slang && (
        <div class="note">
          <h3>{TONES[slang.tone]}</h3>
          <p>{slang.from}</p>
          <p class="example"><Hanzi zh={slang.example.zh} py={slang.example.py} /><Meaning of={slang.example} /></p>
          <p class="soft">Sources: {slang.sources.map((s, i) => <>{i > 0 && ', '}<a href={s} target="_blank" rel="noreferrer">{new URL(s).hostname.replace('www.', '')}</a></>)}</p>
        </div>
      )}
    </>
  );
}

/** The word card. It is in the page one time only. */
export function WordCard() {
  const [word, setWord] = useState<Word | null>(null);
  show = setWord;
  useEffect(() => {
    // The Back button changes the screen, so the card must close too.
    const close = () => setWord(null);
    addEventListener('hashchange', close);
    return () => removeEventListener('hashchange', close);
  }, []);
  if (!word) return null;
  return <Sheet label={`Word card for ${word.zh}`} onClose={() => setWord(null)}><WordDetails word={word} /></Sheet>;
}

/** Button with a word. It opens the word card. */
export function WordTile({ word }: { word: Word }) {
  const learnt = useStore().cards.has(word.zh);
  return (
    <button type="button" class={`word ${word.phrase ? 'phrase' : ''} ${learnt ? 'learnt' : ''}`} data-focus={`word-${word.zh}`} onClick={() => openWord(word)}>
      <Hanzi zh={word.zh} py={word.py} /><Meaning of={word} />{learnt && <span class="sr">Learnt</span>}
    </button>
  );
}
