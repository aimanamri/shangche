import { useEffect, useState } from 'preact/hooks';
import { mark } from '../core/pinyin';
import { audioIndex, hush, saySyllable } from '../data/audio';
import { lib } from '../data/content';
import { Go, Hanzi, Icon, Listen, Meaning, PageHead } from '../ui/parts';
import { Strip } from '../ui/scene';
import { openWord } from '../ui/wordcard';

/** Pitch of each tone on a scale from 1 (low) to 5 (high). This is the usual way to draw them. */
const PITCH = ['M6 12H58', 'M6 34C24 32 44 20 58 10', 'M6 34C16 48 30 50 38 46C48 40 54 28 58 22', 'M6 10L58 50'];
const NAMES = ['High and flat', 'Goes up', 'Low, then up a little', 'Falls fast'];

/** Draws the pitch line of a tone from 1 to 4. */
export const Pitch = ({ tone }: { tone: number }) => (
  <svg class="pitch" viewBox="0 0 64 60" aria-hidden="true"><path class="pitch-grid" d="M4 10H60M4 30H60M4 50H60" /><path class="pitch-line" d={PITCH[tone - 1]} pathLength={1} /></svg>
);

const SOUNDS: [title: string, keys: string[], text: string][] = [
  ['j, q, x', ['ji1', 'qi1', 'xi1'], 'Keep the tip of your tongue down, behind your lower teeth. x is like し in Japanese. q is like ち with a strong puff of air. j is the same as q, but without the puff.'],
  ['zh, ch, sh, r', ['zhi1', 'chi1', 'shi1', 'ri4'], 'Pull the tip of your tongue back and up. zh is close to c in Malay “cari”, but further back. ch is zh with a strong puff of air. For r, put your tongue as for sh and add your voice. Do not roll it.'],
  ['z, c, s', ['zi1', 'ci1', 'si1'], 'Put your tongue behind your teeth. z is close to つ in Japanese. c is like “ts” in “cats”, with a puff of air. It is never like c in Malay. s is the same as in Malay.'],
  ['b and p, d and t, g and k', ['ba1', 'pa1', 'da1', 'ta1', 'ga1', 'ka1'], 'The difference is the air, not the voice. b is like p in Malay “pagi”, without a puff. p has a strong puff. Hold your hand in front of your mouth and feel it.'],
  ['ü', ['nv3', 'lv4', 'ju1', 'yu3'], 'Say “i” and make your lips round. Pinyin writes u after j, q, x and y, but the sound is still ü.'],
  ['-n and -ng', ['fan4', 'fang4', 'xin1', 'xing1'], 'You know this from Malay: “makan” ends with -n, and “datang” ends with -ng.'],
];

const STARTS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const startOf = (s: string) => /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(s)?.[0] ?? '';

function Sound({ id, children }: { id: string; children?: string }) {
  const [state, setState] = useState(''), letters = id.slice(0, -1), tone = Number(id.slice(-1));
  const play = () => { setState('playing'); void saySyllable(id).then(() => setState(''), () => setState('failed')); };
  return <button type="button" class={`sound ${state}`} onClick={play} aria-label={`Listen to ${mark(letters, tone)}, tone ${tone}`}>{children ?? mark(letters, tone)}{state === 'failed' && <span class="soft">No connection</span>}</button>;
}

function Table() {
  const [all, setAll] = useState<string[]>([]), [start, setStart] = useState('b'), [open, setOpen] = useState('ba');
  useEffect(() => { void audioIndex().then((i) => setAll([...new Set(Object.keys(i.s).map((k) => k.slice(0, -1)))].sort()), () => setAll([])); }, []);
  const pick = (s: string) => { setStart(s); setOpen(all.find((x) => startOf(x) === s) ?? ''); };
  return (
    <>
      <div class="chips" role="group" aria-label="First sound">{[...STARTS, ''].map((s) => <button key={s} type="button" aria-pressed={s === start} onClick={() => pick(s)}>{s || 'none'}</button>)}</div>
      <div class="chips wide" role="group" aria-label="Syllable">{all.filter((x) => startOf(x) === start).map((x) => <button key={x} type="button" aria-pressed={x === open} onClick={() => setOpen(x)}>{mark(x, 5)}</button>)}</div>
      {open && <div class="four" aria-label={`Four tones of ${open}`} role="group">{[1, 2, 3, 4].map((t) => <Sound key={t} id={`${open}${t}`} />)}</div>}
      <p class="soft">Not every tone of a syllable is a real word. All of them are good practice for your ear.</p>
    </>
  );
}

/** Page about the sounds of Mandarin. */
export function Tones() {
  useEffect(() => hush, []);
  const word = (zh: string) => lib().words.get(zh)!;
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title="Tones and Pinyin" back={['learn', 'Learn']}><p>Pinyin writes the sound of each character with letters. The mark on top shows the tone.</p></PageHead>
        <section><h2>Four tones and one light tone</h2>
          <p>The tone is part of the word. These five words have the same letters and different meanings.</p>
          <ol class="tones">{['妈', '麻', '马', '骂'].map((zh, i) => (
            <li key={zh}><Pitch tone={i + 1} /><button type="button" class="tone-word" onClick={() => openWord(word(zh))}><Hanzi zh={zh} py={word(zh).py} /></button><p><b>{NAMES[i]}</b><Meaning of={word(zh)} /></p><Listen zh={zh} class="round" /></li>
          ))}<li class="light"><button type="button" class="tone-word" onClick={() => openWord(word('吗'))}><Hanzi zh="吗" py="ma" /></button><p><b>Light and short</b><Meaning of={word('吗')} /></p><Listen zh="吗" class="round" /></li></ol>
          <Go to="review/tones">Train your ear</Go>
        </section>
        <section><h2>When a tone changes</h2>
          <ul class="rules">
            <li><h3>Two third tones together</h3><p>The first one becomes a second tone. You write nǐ hǎo and you say ní hǎo.</p><Listen zh="你好" text="你好" class="quiet" /></li>
            <li><h3>不 before a fourth tone</h3><p>bù becomes bú: 不是 is bú shì. Before other tones it stays bù: 不好 is bù hǎo.</p><Listen zh="不是" text="不是" class="quiet" /></li>
            <li><h3>一 before another word</h3><p>yī becomes yí before a fourth tone: 一个 is yí gè. It becomes yì before the other tones: 一杯 is yì bēi. In numbers it stays yī.</p><Listen zh="一个" text="一个" class="quiet" /></li>
          </ul>
          <p class="soft">This app writes the tone that you say, so 不是 shows bú shì. For two third tones it writes the original marks, as dictionaries do.</p>
        </section>
        <section><h2>Difficult sounds</h2>
          <ul class="rules">{SOUNDS.map(([title, keys, text]) => <li key={title}><h3>{title}</h3><p>{text}</p><div class="four">{keys.map((k) => <Sound key={k} id={k} />)}</div></li>)}</ul>
        </section>
        <section><h2>All syllables</h2><p>Pick the first sound, then a syllable, then a tone.</p><Table />
          <p class="soft"><Icon name="sound" /> These sounds need a connection, or the download “All syllables” in <a href="#/settings">Settings</a>.</p>
        </section>
      </div>
    </>
  );
}
