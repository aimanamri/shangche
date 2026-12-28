import { render } from 'preact';
import './style.css';
import { downloadPack } from './data/audio';
import { loadLibrary } from './data/content';
import { openStore, startTimer } from './data/store';
import { App } from './ui/app';
import { startSky } from './ui/scene';

const root = document.getElementById('app')!;

/** Starts the offline worker. The development server has none, because it would keep old files. */
async function startWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.register('sw.js').catch((error: unknown) => {
    console.error('Offline use is not available', error);
    return null;
  });
}

/** Gets the main sounds after the first screen, so the start stays fast. */
function getSounds(): void {
  const slow = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!('caches' in window) || slow) return;
  const get = () => downloadPack('core').catch(() => addEventListener('online', get, { once: true }));
  setTimeout(get, 4000);
}

try {
  startSky();
  // The store adds your own words to the library, so the library comes first.
  await loadLibrary();
  const store = await openStore();
  root.replaceChildren();
  render(<App worker={startWorker()} />, root);
  startTimer();
  // Asks the browser to keep the data. Only a person with progress needs it.
  if (store.cards.size > 0) void navigator.storage?.persist?.();
  getSounds();
} catch (error) {
  console.error(error);
  const text = document.createElement('p');
  text.className = 'loading';
  text.textContent = 'The app did not load. Check your connection and open this page again.';
  root.replaceChildren(text);
}
