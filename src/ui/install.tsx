import { useState } from 'preact/hooks';

/** Chrome and Edge send this event when the app can be installed. It is not in the TypeScript library. */
interface InstallEvent extends Event { prompt(): Promise<{ outcome: string }> }
let waiting: InstallEvent | null = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as InstallEvent; });

/** True when the app runs from the Home Screen or the Dock. */
export const installed = (): boolean => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** True on an iPhone or iPad. A new iPad says that it is a Mac, so the touch points help. */
export const onIos = (): boolean => /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

/** Steps to put the app on the Home Screen or in the Dock. */
export function Install() {
  const [event, setEvent] = useState(waiting);
  if (installed()) return <p>The app is on your device. You can open it without a connection.</p>;
  if (event) return <><p>Install the app to open it like any other app, also without a connection.</p><button type="button" class="secondary" onClick={() => { void event.prompt(); waiting = null; setEvent(null); }}>Install the app</button></>;
  const steps = onIos()
    ? ['Open this page in Safari.', 'Tap the Share button. In some versions it is in the … menu.', 'Pick Add to Home Screen, then tap Add.']
    : navigator.userAgent.includes('Macintosh') && !/Chrome|Firefox/.test(navigator.userAgent)
      ? ['Open the File menu in Safari.', 'Pick Add to Dock.']
      : ['Open this page in Chrome or Edge.', 'Click the install button in the address bar.'];
  return (
    <>
      <ol class="steps">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p>Do this before you start. Safari can delete the data of a page after 7 days without a visit, and an app on the Home Screen is safer.</p>
      {onIos() && <p class="soft">The app on the Home Screen has its own progress. To move older progress, save a backup here and open it there.</p>}
    </>
  );
}
