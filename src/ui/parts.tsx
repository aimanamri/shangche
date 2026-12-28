import type { ComponentChildren, TargetedMouseEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Settings } from '../core/backup';
import { pairs } from '../core/pinyin';
import { hush, playBlob, say } from '../data/audio';
import { asset, type Meaning } from '../data/content';
import { setSettings, useStore } from '../data/store';

/** Shows one sign from `signs.svg`. A screen reader skips it. */
export const Icon = ({ name }: { name: string }) => (
  <svg class="icon" aria-hidden="true"><use href={`${asset('signs.svg')}#${name}`} /></svg>
);

/**
 * Shows Pinyin above each character, like furigana.
 * The zh-Hans mark stops Japanese character shapes on a device that prefers Japanese.
 */
export function Hanzi({ zh, py, hide = false }: { zh: string; py: string; hide?: boolean }) {
  return (
    <span class="zh" lang="zh-Hans">
      {hide ? zh : pairs(zh, py).map(([c, s], i) => (s ? <ruby key={i}>{c}<rt>{s}</rt></ruby> : c))}
    </span>
  );
}

/** Picks the meaning in the chosen language, or English when the word has no other one yet. */
export const meaningOf = (m: Meaning, lang: Settings['lang']): string => m[lang] ?? m.en;
/** Shows one meaning at a time, in the chosen language. */
export function Meaning({ of, class: cls = '' }: { of: Meaning; class?: string }) {
  const { lang } = useStore().settings;
  return <span class={`meaning ${cls}`} lang={of[lang] ? lang : 'en'}>{meaningOf(of, lang)}</span>;
}

/** A group of buttons where one is active. */
export function Segmented<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly (readonly [T, string, string?])[]; onPick: (value: T) => void }) {
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A long group scrolls sideways on a phone, so show the active button.
    const box = group.current?.parentElement, active = group.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box?.classList.contains('scroll') && active) box.scrollLeft = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2;
  }, [value]);
  return (
    <div class="segmented" role="group" aria-label={label} ref={group}>
      {options.map(([v, text, lang]) => <button key={v} type="button" lang={lang} aria-pressed={v === value} onClick={() => onPick(v)}>{text}</button>)}
    </div>
  );
}
/** Switch for English, Malay and Japanese meanings. */
export function LangSwitch() {
  const { lang } = useStore().settings;
  return <Segmented label="Meaning language" value={lang} options={[['en', 'English', 'en'], ['ms', 'Melayu', 'ms'], ['ja', '日本語', 'ja']]} onPick={(v) => setSettings({ lang: v })} />;
}

/** Button that plays a word. The slow button keeps the pitch, so the tones stay correct. */
export function Listen({ zh, slow = false, text, class: cls = 'listen', children }: { zh: string; slow?: boolean; text?: string; class?: string; children?: ComponentChildren }) {
  const [state, setState] = useState<'idle' | 'playing' | 'failed'>('idle');
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const play = async () => {
    setState('playing');
    const next = await say(zh, slow).then(() => 'idle' as const, () => 'failed' as const);
    if (alive.current) setState(next);
  };
  return (
    <button type="button" class={`${cls} ${state === 'playing' ? 'playing' : ''}`} onClick={play} aria-label={text ? undefined : `Listen to ${zh}`}>
      <Icon name="sound" />{children ?? (text && <span>{state === 'failed' ? 'No sound here' : text}</span>)}
    </button>
  );
}

/** Records your voice and plays it next to the example. The recording stays in memory and is gone when you leave. */
export function Recorder({ zh }: { zh: string }) {
  const [state, setState] = useState<'idle' | 'recording' | 'ready' | 'blocked'>('idle');
  const recorder = useRef<MediaRecorder | null>(null), sound = useRef<Blob | null>(null);
  const stop = () => { if (recorder.current?.state === 'recording') recorder.current.stop(); };
  useEffect(() => { sound.current = null; setState('idle'); return stop; }, [zh]);
  if (!('MediaRecorder' in window) || !navigator.mediaDevices) return null;
  const start = async () => {
    hush();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), parts: Blob[] = [];
      recorder.current = r;
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        // Turn the microphone off immediately.
        for (const track of stream.getTracks()) track.stop();
        sound.current = new Blob(parts, { type: r.mimeType });
        setState('ready');
      };
      r.start();
      setState('recording');
      setTimeout(stop, 10_000);
    } catch {
      setState('blocked');
    }
  };
  const compare = async () => {
    if (!sound.current) return;
    await say(zh).catch(() => undefined);
    await playBlob(sound.current).catch(() => undefined);
  };
  return (
    <div class="recorder">
      <button type="button" class={`quiet ${state === 'recording' ? 'recording' : ''}`} onClick={state === 'recording' ? stop : start}>
        <Icon name={state === 'recording' ? 'stop' : 'mic'} />{state === 'recording' ? 'Stop' : state === 'ready' ? 'Record again' : 'Record yourself'}
      </button>
      {state === 'ready' && <button type="button" class="quiet" onClick={compare}><Icon name="play" />Example, then you</button>}
      {state === 'blocked' && <p class="soft" role="status">The microphone is off. Allow it in the settings of your browser.</p>}
    </div>
  );
}

/** Thin track with a small train that shows the finished part. */
export function Track({ part, label }: { part: number; label: string }) {
  const at = `${Math.max(0, Math.min(1, part)) * 100}%`;
  return <div class="goal" role="img" aria-label={label}><span style={{ width: at }} /><i style={{ left: at }} /></div>;
}

/** Link that looks like the main button. */
export const Go = ({ to, children, class: cls = 'start' }: { to: string; children: ComponentChildren; class?: string }) => <a class={cls} href={`#/${to}`}>{children}</a>;

/** Head of a screen with a link back. */
export function PageHead({ title, back, children }: { title: ComponentChildren; back?: [to: string, name: string]; children?: ComponentChildren }) {
  return (
    <header class="page-head">
      {back && <a class="back" href={`#/${back[0]}`}><Icon name="back" />{back[1]}</a>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}

// Safari does not focus a button after a tap, so remember the last button that opens a dialog.
let tapped: HTMLElement | null = null;
addEventListener('click', (e) => { tapped = (e.target as Element).closest<HTMLElement>('[data-focus]') ?? tapped; }, { capture: true });

/** Dialog that uses the browser element, so focus and the Escape key work without extra code. */
export function Sheet({ label, onClose, children, class: cls = 'card' }: { label: string; onClose: () => void; children: ComponentChildren; class?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const active = document.activeElement as HTMLElement | null, opener = active && active !== document.body && active.id !== 'main' ? active : tapped, name = opener?.dataset.focus;
    ref.current?.showModal();
    return () => {
      hush();
      // A change of language draws the opener again. Then the name finds the new one.
      const target = opener?.isConnected ? opener : name ? document.querySelector<HTMLElement>(`[data-focus="${CSS.escape(name)}"]`) : null;
      target?.focus({ preventScroll: true });
    };
  }, []);
  const outside = (e: TargetedMouseEvent<HTMLDialogElement>) => { if (e.target === ref.current) onClose(); };
  return (
    <dialog ref={ref} class={cls} aria-label={label} onClose={onClose} onClick={outside}>
      <button type="button" class="close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      {children}
    </dialog>
  );
}
