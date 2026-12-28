import { useState } from 'preact/hooks';
import { hereIndex, stops } from '../core/line';
import { plain } from '../core/pinyin';
import { lib, type Word } from '../data/content';
import { useStore } from '../data/store';
import { LineMap } from '../ui/linemap';
import { Go, Hanzi, Icon, LangSwitch, Meaning, PageHead, Segmented, Track } from '../ui/parts';
import { Strip } from '../ui/scene';
import { openWord } from '../ui/wordcard';
import { Missing } from './simple';

/** Finds words from Hanzi, Pinyin without tones, or a meaning in any language. The best match comes first. */
export function search(text: string, words: Iterable<Word>, limit = 30): Word[] {
  const raw = text.trim().toLowerCase(), key = plain(text);
  if (!raw) return [];
  const found: [number, Word][] = [];
  for (const w of words) {
    const py = plain(w.py), means = [w.en, w.ms, w.ja].filter((m) => m !== undefined).map((m) => m.toLowerCase());
    const rank = w.zh === raw || (key && py === key) || means.includes(raw) ? 0
      : w.zh.includes(raw) || (key && py.startsWith(key)) ? 1
      : means.some((m) => m.split(/[\s,;()]+/).includes(raw)) ? 2
      : raw.length > 2 && means.some((m) => m.includes(raw)) ? 3 : -1;
    if (rank >= 0) found.push([rank, w]);
  }
  return found.sort((a, b) => a[0] - b[0] || a[1].zh.length - b[1].zh.length).slice(0, limit).map(([, w]) => w);
}

/** One row with a word. It opens the word card. */
export function WordRow({ word }: { word: Word }) {
  const learnt = useStore().cards.has(word.zh);
  return (
    <li><button type="button" class="word-row" data-focus={`row-${word.zh}`} onClick={() => openWord(word)}>
      <Hanzi zh={word.zh} py={word.py} /><Meaning of={word} />{learnt && <span class="state"><Icon name="done" /><span class="sr">Learnt</span></span>}
    </button></li>
  );
}

/** Index of everything that you can learn. */
export function Learn() {
  const s = useStore(), { topics, words, hsk } = lib(), [text, setText] = useState('');
  const line = stops(topics, (zh) => s.cards.has(zh), (m) => m in s.marks), found = search(text, words.values());
  const count = (list: Word[]) => list.filter((w) => s.cards.has(w.zh)).length;
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title="Learn"><LangSwitch /></PageHead>
        <section>
          <label class="search"><Icon name="search" /><span class="sr">Find a word</span>
            <input type="search" value={text} placeholder="Find a word: 咖啡, kafei, coffee, kopi" autocomplete="off" autocapitalize="off" spellcheck={false} onInput={(e) => setText(e.currentTarget.value)} />
          </label>
          {text.trim() && <><p class="soft" role="status">{found.length ? `${found.length} words` : 'No word found. Try the Pinyin without tones.'}</p><ul class="rows">{found.map((w) => <WordRow key={w.zh} word={w} />)}</ul></>}
        </section>
        <section class="doors">
          <a class="door" href="#/tones"><Icon name="tones" /><span><b>Tones and Pinyin</b>Hear every sound of Mandarin</span></a>
          <a class="door" href="#/typing"><Icon name="keyboard" /><span><b>Type Chinese</b>Set up your iPhone, Mac or Windows</span></a>
          <a class="door" href="#/review/class"><Icon name="ordering" /><span><b>My class</b>Add the words from your lessons</span></a>
        </section>
        <section>
          <h2>HSK word lists</h2>
          <p class="soft">The new HSK 3.0 lists. Each list has only the words that are new at its level.</p>
          <ul class="levels">{([1, 2, 3] as const).map((n) => (
            <li key={n}>
              <div class="goal-row"><h3>HSK {n}</h3><p>{count(hsk[n])} of {hsk[n].length} words</p></div>
              <Track part={count(hsk[n]) / hsk[n].length} label={`${count(hsk[n])} of ${hsk[n].length} words learnt`} />
              <div class="buttons"><Go to={`hsk/${n}`} class="secondary">Open the list</Go><Go to={`check/${n}`} class="quiet">{s.marks[`test:${n}`] ? 'Passed. Check again' : 'Practice check'}</Go></div>
            </li>
          ))}</ul>
        </section>
        <section class="line"><h2>Stations</h2><p class="line-help">Tap a station to open its words and its conversation.</p>
          <LineMap line={line} here={hereIndex(line)} onPick={(i) => { const x = line[i]!; location.hash = x.check ? `/check/${x.check}` : `/topic/${x.id}`; }} />
        </section>
      </div>
    </>
  );
}

/** All words of one HSK level. */
export function HskPage({ level }: { level: string }) {
  const { cards } = useStore(), [view, setView] = useState<'open' | 'all'>('open');
  if (!/^[123]$/.test(level)) return <Missing />;
  const n = Number(level) as 1 | 2 | 3, words = lib().hsk[n].map((w) => lib().words.get(w.zh)!);
  const done = words.filter((w) => cards.has(w.zh)).length, list = view === 'all' ? words : words.filter((w) => !cards.has(w.zh));
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title={`HSK ${n}`} back={['learn', 'Learn']}><p>{done} of {words.length} words learnt</p></PageHead>
        <div class="toolbar"><Go to={`lesson/hsk${n}`}>{done < words.length ? 'Learn 5 words' : 'Practise again'}</Go><LangSwitch /></div>
        {n > 1 && <p class="soft">Most HSK {n} words have an English meaning only. The words that are also at a station have all three languages.</p>}
        <Segmented label="Words" value={view} options={[['open', `Not learnt (${words.length - done})`], ['all', `All (${words.length})`]]} onPick={setView} />
        <ul class="rows many">{list.map((w) => <WordRow key={w.zh} word={w} />)}</ul>
      </div>
    </>
  );
}
