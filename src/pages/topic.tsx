import { useEffect, useRef, useState } from 'preact/hooks';
import { CONFIG } from '../config';
import { hush, say } from '../data/audio';
import { lib } from '../data/content';
import { addToDay, setMark, useStore } from '../data/store';
import { Go, Hanzi, Icon, LangSwitch, Listen, Meaning, PageHead, Recorder, Segmented } from '../ui/parts';
import { Strip } from '../ui/scene';
import { WordTile } from '../ui/wordcard';
import { Missing } from './simple';

/** All words of one station and its conversation. */
export function TopicPage({ id }: { id: string }) {
  const { cards } = useStore(), topic = lib().topics.find((t) => t.id === id);
  const [playing, setPlaying] = useState(-1), run = useRef(0);
  useEffect(() => () => { run.current += 1; hush(); }, []);
  if (!topic) return <Missing />;
  const done = topic.words.filter((w) => cards.has(w.zh)).length;
  const words = topic.words.filter((w) => !w.phrase), phrases = topic.words.filter((w) => w.phrase);
  const playAll = async () => {
    const mine = (run.current += 1);
    if (playing >= 0) { hush(); setPlaying(-1); return; }
    for (const [i, l] of topic.talk.entries()) {
      if (mine !== run.current) return;
      setPlaying(i);
      await say(l.zh).catch(() => undefined);
    }
    if (mine === run.current) setPlaying(-1);
  };
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title={<><Hanzi zh={topic.zh} py={topic.py} /> <Meaning of={topic} /></>} back={['', 'Your line']}><p>{done} of {topic.words.length} words learnt</p></PageHead>
        <div class="toolbar">
          <Go to={`lesson/${id}`}>{done >= topic.words.length ? 'Practise again' : done ? 'Continue the lesson' : 'Start the lesson'}</Go>
          <LangSwitch />
        </div>
        {id === 'tones' && <p><a href="#/tones">Open Tones and Pinyin to hear every sound</a></p>}
        <section><h2>Words</h2><div class="tiles">{words.map((w) => <WordTile key={w.zh} word={w} />)}</div></section>
        {phrases.length > 0 && <section><h2>Phrases</h2><div class="tiles wide">{phrases.map((w) => <WordTile key={w.zh} word={w} />)}</div></section>}
        <section>
          <div class="goal-row"><h2>Conversation</h2><button type="button" class="quiet" onClick={playAll}><Icon name={playing >= 0 ? 'stop' : 'play'} />{playing >= 0 ? 'Stop' : 'Play all'}</button></div>
          <ol class="talk">{topic.talk.map((l, i) => <li key={i} class={`${l.who === 'B' ? 'me' : ''} ${i === playing ? 'now' : ''}`}><Hanzi zh={l.zh} py={l.py} /><Meaning of={l} /><Listen zh={l.zh} class="round" /></li>)}</ol>
          <Go to={`talk/${id}`} class="secondary">Practise this conversation</Go>
        </section>
      </div>
    </>
  );
}

/** Conversation practice: the app says one person, and you say the other one. */
export function Talk({ id }: { id: string }) {
  const topic = lib().topics.find((t) => t.id === id);
  const [me, setMe] = useState<'A' | 'B'>('B'), [at, setAt] = useState(0), [shown, setShown] = useState(false);
  const line = topic?.talk[at], mine = line?.who === me;
  useEffect(() => { if (line && !mine) void say(line.zh).catch(() => undefined); return hush; }, [at, me]);
  if (!topic) return <Missing />;
  const next = () => {
    setShown(false);
    setAt(at + 1);
    if (at + 1 === topic.talk.length) { addToDay({ talks: 1, points: CONFIG.points.talk }); setMark(`talk:${id}`); }
  };
  const restart = (who = me) => { setMe(who); setAt(0); setShown(false); };
  return (
    <div class="content focus">
      <PageHead title="Conversation" back={[`topic/${id}`, topic.en]}><LangSwitch /></PageHead>
      <Segmented label="Your part" value={me} options={[['A', 'I am A'], ['B', 'I am B']]} onPick={restart} />
      <ol class="talk">{topic.talk.slice(0, at).map((l, i) => <li key={i} class={l.who === me ? 'me' : ''}><Hanzi zh={l.zh} py={l.py} /><Meaning of={l} /></li>)}</ol>
      {!line && <div class="stack"><p>You finished this conversation.</p><button type="button" class="start" onClick={() => restart(me === 'A' ? 'B' : 'A')}>Change the parts</button><Go to="" class="secondary">Back to the line</Go></div>}
      {line && !mine && <div class="turn"><p class="ask">{line.who} says</p><p class="talk-line"><Hanzi zh={line.zh} py={line.py} /></p><p><Meaning of={line} /></p><div class="card-actions"><Listen zh={line.zh} text="Listen again" /><Listen zh={line.zh} slow text="Slow" class="quiet" /></div><button type="button" class="start" onClick={next}>Next</button></div>}
      {line && mine && (
        <div class="turn">
          <p class="ask">Your turn. Say this in Mandarin.</p><p class="card-meaning"><Meaning of={line} /></p>
          <Recorder zh={line.zh} />
          {shown ? <><p class="talk-line"><Hanzi zh={line.zh} py={line.py} /></p><div class="card-actions"><Listen zh={line.zh} text="Listen" /></div><button type="button" class="start" onClick={next}>Next</button></> : <button type="button" class="start" onClick={() => { setShown(true); void say(line.zh).catch(() => undefined); }}>Show the sentence</button>}
        </div>
      )}
    </div>
  );
}
