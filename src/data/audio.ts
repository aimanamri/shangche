import { asset, load } from './content';

type Clip = [pack: PackName, start: number, length: number];
/** Audio downloads. `core` comes with the app; the user picks the others in Settings. */
export type PackName = 'core' | 'hsk2' | 'hsk3' | 'syllables';
interface Index { w: Record<string, Clip>; s: Record<string, Clip>; packs: Record<PackName, { version: string; bytes: number }> }

const CACHE = 'shangche-audio';
/** Gives the list of all recordings. */
export const audioIndex = (): Promise<Index> => load<Index>('audio.json');
const address = (index: Index, pack: PackName) => asset(`data/audio-${pack}.bin?v=${index.packs[pack].version}`);

const open = new Map<PackName, Blob>();
async function saved(index: Index, pack: PackName): Promise<Blob | null> {
  if (open.has(pack)) return open.get(pack)!;
  if (!('caches' in window)) return null;
  const hit = await (await caches.open(CACHE)).match(address(index, pack));
  if (!hit) return null;
  // A blob from the cache stays on the disk. Only the short part that plays goes into memory.
  const blob = await hit.blob();
  open.set(pack, blob);
  return blob;
}

async function clip(index: Index, [pack, start, length]: Clip): Promise<Blob> {
  const file = await saved(index, pack);
  if (file) return file.slice(start, start + length, 'audio/mpeg');
  // The pack is not on the device. Get only the bytes of this recording.
  const reply = await fetch(address(index, pack), { headers: { Range: `bytes=${start}-${start + length - 1}` } });
  if (!reply.ok) throw new Error(`Audio ${reply.status}`);
  const part = await reply.blob();
  // Some servers ignore the range and send the full file.
  return reply.status === 206 ? part.slice(0, length, 'audio/mpeg') : part.slice(start, start + length, 'audio/mpeg');
}

/** Tells which packs are on this device. */
export async function packStatus(): Promise<Record<PackName, { ready: boolean; bytes: number }>> {
  const index = await audioIndex();
  const names = Object.keys(index.packs) as PackName[];
  const rows = await Promise.all(names.map(async (n) => [n, { ready: (await saved(index, n)) !== null, bytes: index.packs[n].bytes }] as const));
  return Object.fromEntries(rows) as Record<PackName, { ready: boolean; bytes: number }>;
}

/**
 * Downloads one pack for offline use.
 * @param onPart - Gets the finished part from 0 to 1.
 */
export async function downloadPack(pack: PackName, onPart?: (part: number) => void): Promise<void> {
  const index = await audioIndex(), url = address(index, pack);
  if (await saved(index, pack)) return;
  const reply = await fetch(url);
  if (!reply.ok || !reply.body) throw new Error(`Download ${reply.status}`);
  const parts: BlobPart[] = [], reader = reply.body.getReader();
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    parts.push(next.value as BlobPart);
    size += next.value.byteLength;
    onPart?.(size / index.packs[pack].bytes);
  }
  if (size !== index.packs[pack].bytes) throw new Error('The download is not complete.');
  const cache = await caches.open(CACHE);
  // Remove the old version of the same pack. The other packs stay.
  for (const old of await cache.keys()) if (new URL(old.url).pathname === new URL(url).pathname) await cache.delete(old);
  await cache.put(url, new Response(new Blob(parts), { headers: { 'Content-Type': 'application/octet-stream' } }));
}
/** Removes one pack from this device. */
export async function removePack(pack: PackName): Promise<void> {
  const index = await audioIndex();
  open.delete(pack);
  await (await caches.open(CACHE)).delete(address(index, pack));
}

/* ---- Playing ---- */

/** Makes a tenth of a second of silence. Safari refuses a sound file without samples. */
function silence(): Blob {
  const samples = 800, view = new DataView(new ArrayBuffer(44 + samples));
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples, true); text(8, 'WAVEfmt ');
  // 8000 samples each second, one channel, 8 bits
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true); text(36, 'data'); view.setUint32(40, samples, true);
  for (let i = 0; i < samples; i += 1) view.setUint8(44 + i, 128);
  return new Blob([view.buffer], { type: 'audio/wav' });
}
const player = new Audio();
let turn = 0, link = '';
// iOS plays sound only after a touch. One silent sound at the first touch opens the player for the next sounds.
addEventListener('pointerdown', () => { if (player.paused && !player.src) { link = URL.createObjectURL(silence()); player.src = link; player.play().catch(() => undefined); } }, { once: true, capture: true });

/** Stops all sound. */
export function hush(): void {
  turn += 1;
  player.pause();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

/**
 * Plays any sound and waits for its end.
 * @param rate - 1 is the normal speed. The pitch stays the same, so the tones stay correct.
 */
export async function playBlob(sound: Blob, rate = 1): Promise<void> {
  hush();
  const mine = turn;
  if (link) URL.revokeObjectURL(link);
  link = URL.createObjectURL(sound);
  player.src = link;
  player.playbackRate = rate;
  await player.play();
  await new Promise<void>((done) => {
    const end = () => { for (const t of ['ended', 'pause', 'error']) player.removeEventListener(t, end); done(); };
    for (const t of ['ended', 'pause', 'error']) player.addEventListener(t, end);
  });
  if (mine !== turn) throw new DOMException('Another sound started', 'AbortError');
}

/** Finds a Mandarin voice. iOS can answer `zh` with a Cantonese voice, so the voice must be zh-CN. */
function mandarin(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => /^(zh[-_]CN|cmn)/i.test(v.lang));
  return voices.find((v) => v.localService) ?? voices[0];
}
function speak(text: string, rate: number): Promise<void> {
  hush();
  if (!('speechSynthesis' in window)) return Promise.reject(new Error('No voice'));
  const words = new SpeechSynthesisUtterance(text), voice = mandarin();
  words.lang = 'zh-CN';
  if (voice) words.voice = voice;
  words.rate = 0.9 * rate;
  return new Promise((done, fail) => {
    words.onend = () => done();
    words.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? done() : fail(new Error(e.error)));
    speechSynthesis.speak(words);
  });
}
// The list of voices loads later in some browsers.
if ('speechSynthesis' in window) speechSynthesis.getVoices();

/** Tells if a word or a sentence has a recording. */
export const hasRecording = async (zh: string): Promise<boolean> => zh in (await audioIndex()).w;
/** Says a word or a phrase. It uses the recording first and the device voice second. */
export async function say(zh: string, slow = false): Promise<void> {
  const rate = slow ? 0.65 : 1, index = await audioIndex(), own = index.w[zh];
  if (own) {
    try {
      return await playBlob(await clip(index, own), rate);
    } catch (error) {
      if ((error as Error).name === 'AbortError') return undefined;
    }
  }
  return speak(zh, rate);
}
/** Plays one syllable, for example `ma3`. */
export async function saySyllable(key: string): Promise<void> {
  const index = await audioIndex(), own = index.s[key];
  if (!own) throw new Error(`No sound for ${key}`);
  await playBlob(await clip(index, own)).catch((e: Error) => { if (e.name !== 'AbortError') throw e; });
}
