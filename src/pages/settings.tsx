import { useEffect, useRef, useState } from 'preact/hooks';
import { calendarFile } from '../core/calendar';
import { downloadPack, packStatus, removePack, type PackName } from '../data/audio';
import { backupText, deleteAll, importBackup, setSettings, today, useStore } from '../data/store';
import { Install } from '../ui/install';
import { LangSwitch, PageHead, Segmented } from '../ui/parts';
import { saveFile } from '../ui/recapimage';
import { SITE } from '../site';

const size = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

function Stepper({ label, value, step, min, max, unit, onChange }: { label: string; value: number; step: number; min: number; max: number; unit: string; onChange: (n: number) => void }) {
  return (
    <div class="stepper" role="group" aria-label={label}><span>{label}</span>
      <button type="button" aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</button>
      <output>{value} {unit}</output>
      <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</button>
    </div>
  );
}

const PACKS: [PackName, string, string][] = [
  ['core', 'Stations, HSK 1, slang and tones', 'Downloads by itself'],
  ['hsk2', 'HSK 2 words', 'Sounds of the HSK 2 list'],
  ['hsk3', 'HSK 3 words', 'Sounds of the HSK 3 list'],
  ['syllables', 'All syllables', 'Sounds of the Pinyin table'],
];
function Downloads() {
  const [packs, setPacks] = useState<Awaited<ReturnType<typeof packStatus>> | null>(null), [busy, setBusy] = useState<{ pack: PackName; part: number } | null>(null), [note, setNote] = useState('');
  const read = () => packStatus().then(setPacks, () => setNote('The list did not load. Check your connection.'));
  useEffect(() => { void read(); }, []);
  const get = async (pack: PackName) => {
    setNote(''); setBusy({ pack, part: 0 });
    await downloadPack(pack, (part) => setBusy({ pack, part })).catch(() => setNote('The download stopped. Try again with a better connection.'));
    setBusy(null); await read();
  };
  return (
    <>
      <ul class="packs">{PACKS.map(([pack, name, text]) => {
        const p = packs?.[pack];
        return <li key={pack}><span><b>{name}</b><span class="soft">{text}{p && `, ${size(p.bytes)}`}</span></span>
          {busy?.pack === pack ? <progress value={busy.part} aria-label={`Download of ${name}`} /> : !p ? null : p.ready ? (pack === 'core' ? <span>Ready offline</span> : <button type="button" class="quiet" onClick={() => removePack(pack).then(read)}>Ready. Remove</button>) : <button type="button" class="quiet" disabled={busy !== null} onClick={() => get(pack)}>Download</button>}</li>;
      })}</ul>
      <p role="status">{note}</p>
    </>
  );
}

function Reminders() {
  const { settings } = useStore(), [week, setWeek] = useState('07:30'), [weekend, setWeekend] = useState('10:00');
  const save = () => saveFile(new File([calendarFile([{ days: [1, 2, 3, 4, 5], time: week, minutes: settings.weekday }, { days: [6, 0], time: weekend, minutes: settings.weekend }], SITE, new Date())], 'shangche-study-times.ics', { type: 'text/calendar' }));
  return (
    <>
      <p>A web app cannot send you a reminder by itself on an iPhone. This calendar file can: open it, and your calendar shows an alarm on each study day.</p>
      <div class="form two"><label class="field">Monday to Friday<input type="time" required value={week} onInput={(e) => setWeek(e.currentTarget.value || '07:30')} /></label><label class="field">Saturday and Sunday<input type="time" required value={weekend} onInput={(e) => setWeekend(e.currentTarget.value || '10:00')} /></label></div>
      <button type="button" class="secondary" onClick={save}>Save the calendar file</button>
    </>
  );
}

function Backup() {
  const [note, setNote] = useState(''), [sure, setSure] = useState(false), input = useRef<HTMLInputElement>(null);
  const save = () => saveFile(new File([backupText()], `shangche-backup-${today()}.json`, { type: 'application/json' })).then(() => setNote('Keep the backup file in a safe place, for example in iCloud Drive.'));
  const read = async (file: File | undefined) => {
    if (!file) return;
    try {
      const r = await importBackup(await file.text());
      setNote(`Import complete. You now have ${r.words} words and ${r.days} study days.`);
    } catch (error) {
      setNote(`${(error as Error).message} Nothing changed.`);
    }
    if (input.current) input.current.value = '';
  };
  return (
    <>
      <p>Your progress is only on this device. To use it on another device, save a backup here and open it there. The app adds both histories together.</p>
      <div class="buttons"><button type="button" class="secondary" onClick={save}>Save a backup</button><button type="button" class="secondary" onClick={() => input.current?.click()}>Open a backup</button></div>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => read(e.currentTarget.files?.[0])} />
      <p role="status">{note}</p>
      {sure
        ? <div class="notice"><p>This deletes all words, days, points and settings on this device. You cannot undo it. Save a backup first.</p><div class="buttons"><button type="button" class="secondary" onClick={() => setSure(false)}>Keep my progress</button><button type="button" class="quiet" onClick={() => deleteAll()}>Delete everything</button></div></div>
        : <button type="button" class="quiet" onClick={() => setSure(true)}>Delete my progress</button>}
    </>
  );
}

/** All settings, downloads and backups. */
export function SettingsPage() {
  const { settings: s, saved } = useStore();
  return (
    <div class="content focus settings">
      <PageHead title="Settings" back={['me', 'Me']} />
      {!saved && <p class="notice">This browser does not save data for the app. Your progress is gone when you close this page. A private window can cause this.</p>}
      <section><h2>Daily goal</h2>
        <Stepper label="Monday to Friday" value={s.weekday} step={5} min={5} max={240} unit="min" onChange={(weekday) => setSettings({ weekday })} />
        <Stepper label="Saturday and Sunday" value={s.weekend} step={5} min={5} max={240} unit="min" onChange={(weekend) => setSettings({ weekend })} />
        <Stepper label="New words each day" value={s.newWords} step={5} min={5} max={50} unit="words" onChange={(newWords) => setSettings({ newWords })} />
      </section>
      <section><h2>Language and look</h2>
        <div class="setting"><span>Meanings</span><LangSwitch /></div>
        <div class="setting"><span>Pinyin</span><Segmented label="Pinyin" value={s.pinyin ? 'on' : 'off'} options={[['on', 'Show'], ['off', 'Hide']]} onPick={(v) => setSettings({ pinyin: v === 'on' })} /></div>
        <div class="setting"><span>Colours</span><Segmented label="Colours" value={s.theme} options={[['auto', 'Device'], ['light', 'Light'], ['dark', 'Dark']]} onPick={(theme) => setSettings({ theme })} /></div>
      </section>
      <section><h2>Put the app on your device</h2><Install /></section>
      <section><h2>Sounds for offline use</h2><Downloads /></section>
      <section><h2>Study times in your calendar</h2><Reminders /></section>
      <section><h2>Backup</h2><Backup /></section>
    </div>
  );
}
