import { useEffect, useState } from 'preact/hooks';
import { lib, load, type Video } from '../data/content';
import { keepActive, setMark, stopActive, useStore } from '../data/store';
import { Hanzi, Icon, LangSwitch, Meaning, PageHead, Segmented, Sheet } from '../ui/parts';
import { Strip } from '../ui/scene';
import { openWord } from '../ui/wordcard';

const SECTIONS = [['start', 'First steps'], ['hsk1', 'HSK 1'], ['hsk2', 'HSK 2'], ['hsk3', 'HSK 3'], ['local', 'Malaysia and Singapore'], ['net', 'Internet and memes'], ['film', 'Films and TV']] as const;
type Section = (typeof SECTIONS)[number][0];

const seconds = (length: string) => length.split(':').reduce((n, part) => n * 60 + Number(part), 0);
/** Follows the connection of the device. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const set = () => setOnline(navigator.onLine);
    addEventListener('online', set); addEventListener('offline', set);
    return () => { removeEventListener('online', set); removeEventListener('offline', set); };
  }, []);
  return online;
}

/** Links between the two parts of this tab. */
const Parts = ({ now }: { now: 'watch' | 'local' | 'net' }) => (
  <div class="scroll"><Segmented label="Part" value={now} options={[['watch', 'Videos'], ['local', 'Local slang'], ['net', 'Internet slang']]} onPick={(v) => { location.hash = v === 'watch' ? '/watch' : `/slang/${v}`; }} /></div>
);

/** YouTube links by level. YouTube loads only after a tap. */
export function Watch() {
  const { marks } = useStore(), online = useOnline();
  const [videos, setVideos] = useState<Video[] | null>(null), [failed, setFailed] = useState(false);
  const [section, setSection] = useState<Section>(() => (SECTIONS.find(([s]) => s === sessionStorage.getItem('shangche.watch'))?.[0] ?? 'start'));
  const [open, setOpen] = useState<Video | null>(null);
  useEffect(() => { load<Video[]>('videos.json').then(setVideos, () => setFailed(true)); }, []);
  const pick = (s: Section) => { setSection(s); sessionStorage.setItem('shangche.watch', s); };
  const play = (v: Video) => { setOpen(v); setMark(`video:${v.id}`); keepActive(Date.now() + seconds(v.length) * 1000); };
  const close = () => { setOpen(null); stopActive(); };
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title="Watch"><p>Real Mandarin from YouTube. Your study time runs while a video is open here.</p></PageHead>
        <Parts now="watch" />
        {!online && <p class="notice" role="status">You are offline. Videos need a connection. The slang lists work offline.</p>}
        <div class="chips" role="group" aria-label="Level">{SECTIONS.map(([id, name]) => <button key={id} type="button" aria-pressed={id === section} onClick={() => pick(id)}>{name}</button>)}</div>
        {failed && <p>The list did not load. Open this page again when you are online.</p>}
        <ul class="videos">{videos?.filter((v) => v.section === section).map((v) => (
          <li key={v.id}><button type="button" class="video" data-focus={v.id} onClick={() => play(v)}>
            <span class="play"><Icon name="play" /></span>
            <span><b>{v.title}</b><span>{v.why}</span><span class="soft">{v.channel}, {v.length}{marks[`video:${v.id}`] ? ', opened before' : ''}</span></span>
          </button></li>
        ))}</ul>
      </div>
      {open && (
        <Sheet label={open.title} onClose={close} class="card player">
          <h2>{open.title}</h2>
          <div class="frame">
            <iframe src={`https://www.youtube-nocookie.com/embed/${open.id}?cc_load_policy=1&rel=0&playsinline=1`} title={open.title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" />
          </div>
          <p>{open.why}</p>
          <p class="soft">From {open.channel}. <a href={`https://www.youtube.com/watch?v=${open.id}`} target="_blank" rel="noreferrer">Open in YouTube</a></p>
          {open.topic && <p><a href={`#/topic/${open.topic}`} onClick={close}>Open the station “{lib().topics.find((t) => t.id === open.topic)?.en}”</a></p>}
        </Sheet>
      )}
    </>
  );
}

/** Slang from Malaysia and Singapore, or from the Chinese internet. */
export function SlangPage({ group }: { group: string }) {
  const now = group === 'net' ? 'net' : 'local', list = lib().slang.filter((s) => s.group === now);
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title={now === 'net' ? 'China internet slang' : 'Heard in Malaysia and Singapore'} />
        <Parts now={now} />
        <p>{now === 'net' ? 'Words from comments, memes and short videos in China. Internet words get old fast, so listen first and use them later.' : 'Words that people here use every day. In China, some people do not know them.'}</p>
        <LangSwitch />
        <ul class="slang-list">{list.map((s) => (
          <li key={s.zh}><button type="button" data-focus={`slang-${s.zh}`} onClick={() => openWord(s)}><Hanzi zh={s.zh} py={s.py} /><span><Meaning of={s} /><span class="soft">{s.from}</span></span></button></li>
        ))}</ul>
      </div>
    </>
  );
}
