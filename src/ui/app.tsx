import { useEffect, useRef, useState } from 'preact/hooks';
import { asset } from '../data/content';
import { GOAL_EVENT, useStore } from '../data/store';
import { About } from '../pages/about';
import { Check } from '../pages/check';
import { HskPage, Learn } from '../pages/learn';
import { Lesson } from '../pages/lesson';
import { Me, RecapPage } from '../pages/me';
import { Review } from '../pages/review';
import { SettingsPage } from '../pages/settings';
import { Missing } from '../pages/simple';
import { Today } from '../pages/today';
import { Tones } from '../pages/tones';
import { Talk, TopicPage } from '../pages/topic';
import { Typing } from '../pages/typing';
import { SlangPage, Watch } from '../pages/watch';
import { Icon } from './parts';
import { WordCard } from './wordcard';

const TABS = [['', 'today', 'Today'], ['learn', 'learn', 'Learn'], ['review', 'review', 'Review'], ['watch', 'watch', 'Watch'], ['me', 'me', 'Me']] as const;
/** Tells which tab is active for each screen. */
const TAB_OF: Record<string, string> = { '': '', topic: 'learn', lesson: 'learn', talk: 'learn', learn: 'learn', hsk: 'learn', check: 'learn', tones: 'learn', typing: 'learn', review: 'review', watch: 'watch', slang: 'watch', me: 'me', recap: 'me', settings: 'me', about: 'me' };

function Screen({ name, id }: { name: string; id: string }) {
  switch (name) {
    case '': return <Today />;
    case 'learn': return <Learn />;
    case 'topic': return <TopicPage key={id} id={id} />;
    case 'lesson': return <Lesson id={id} />;
    case 'talk': return <Talk key={id} id={id} />;
    case 'hsk': return <HskPage key={id} level={id} />;
    case 'check': return <Check level={id} />;
    case 'tones': return <Tones />;
    case 'typing': return <Typing />;
    case 'review': return <Review mode={id} />;
    case 'watch': return <Watch />;
    case 'slang': return <SlangPage group={id} />;
    case 'me': return <Me />;
    case 'recap': return <RecapPage key={id} month={id} />;
    case 'settings': return <SettingsPage />;
    case 'about': return <About />;
    default: return <Missing />;
  }
}

const read = (): [name: string, id: string] => {
  const [name = '', id = ''] = location.hash.replace(/^#\/?/, '').split('/');
  return [name, id];
};

/** Scroll position of each page in the history, so Back returns to the same place. */
const positions = new Map<number, number>();
let entry = 0, count = 0;
function enter(): void {
  const old = (history.state as { n?: number } | null)?.n;
  if (old === undefined) history.replaceState({ n: (entry = count += 1) }, '');
  else { entry = old; count = Math.max(count, old); }
}

function useRoute(): [string, string] {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    enter();
    const change = () => { enter(); setRoute(read()); };
    const scroll = () => positions.set(entry, scrollY);
    addEventListener('hashchange', change);
    // The address can change between the first drawing and this line.
    setRoute((old) => { const now = read(); return old.join() === now.join() ? old : now; });
    addEventListener('scroll', scroll, { passive: true });
    return () => { removeEventListener('hashchange', change); removeEventListener('scroll', scroll); };
  }, []);
  return route;
}

/** Message and a train when the daily goal is complete. */
function GoalToast() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let timer = 0;
    const open = () => { setShow(true); clearTimeout(timer); timer = window.setTimeout(() => setShow(false), 7000); };
    addEventListener(GOAL_EVENT, open);
    return () => { clearTimeout(timer); removeEventListener(GOAL_EVENT, open); };
  }, []);
  return (
    <div role="status">{show && <>
      <div class="arrive" aria-hidden="true"><div class="train pixel" /></div>
      <div class="toast"><span>Your goal for today is complete. You get 30 points.</span><button type="button" class="quiet" onClick={() => setShow(false)}>Close</button></div>
    </>}</div>
  );
}

/** Asks before it loads a new version, so a lesson does not stop in the middle. */
function UpdateToast({ worker }: { worker: ServiceWorkerRegistration | null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!worker) return;
    const check = () => { if (worker.waiting && navigator.serviceWorker.controller) setReady(true); };
    const found = () => worker.installing?.addEventListener('statechange', check);
    check();
    worker.addEventListener('updatefound', found);
    return () => worker.removeEventListener('updatefound', found);
  }, [worker]);
  if (!ready) return null;
  const update = () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    worker?.waiting?.postMessage('update');
  };
  return <div class="toast" role="status"><span>A new version is ready.</span><button type="button" class="quiet" onClick={update}>Update now</button></div>;
}

/** The complete app: skip link, tabs, one screen and the word card. */
export function App({ worker }: { worker: Promise<ServiceWorkerRegistration | null> }) {
  const [name, id] = useRoute(), tab = TAB_OF[name], main = useRef<HTMLElement>(null), first = useRef(true);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  useStore();
  useEffect(() => { void worker.then(setRegistration); }, []);
  useEffect(() => {
    const title = main.current?.querySelector('h1')?.textContent?.trim();
    document.title = name && title ? `${title}, Shangche` : 'Shangche: Mandarin for the train';
    scrollTo(0, positions.get(entry) ?? 0);
    // A screen reader starts at the new screen, and not at the old link.
    if (!first.current) main.current?.focus({ preventScroll: true });
    first.current = false;
  }, [name, id]);
  return (
    <>
      <a class="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Go to the content</a>
      <nav class="tabs" aria-label="Main">
        {TABS.map(([to, icon, text]) => <a key={to} href={`#/${to}`} aria-current={tab === to ? 'page' : undefined}><Icon name={icon} />{text}</a>)}
      </nav>
      <main id="main" tabIndex={-1} ref={main}><Screen name={name} id={id} /></main>
      <footer class="foot"><a href="#/about">About</a><a href="#/settings">Settings</a><a href={asset('disclaimer.html')}>Disclaimer</a></footer>
      <WordCard />
      <GoalToast />
      <UpdateToast worker={registration} />
    </>
  );
}
