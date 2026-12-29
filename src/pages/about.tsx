import changes from '../changes.json';
import { asset } from '../data/content';
import { VERSION } from '../site';
import { PageHead } from '../ui/parts';

const CREDITS: [name: string, url: string, text: string][] = [
  ['complete-hsk-vocabulary', 'https://github.com/drkameleon/complete-hsk-vocabulary', 'HSK word lists. MIT licence. Many English meanings come from CC-CEDICT (CC BY-SA). I changed some of them.'],
  ['audio-cmn', 'https://github.com/hugolpz/audio-cmn', 'Recordings of the single syllables by human speakers. CC BY-SA 4.0. The app joins the files and does not change the sound.'],
  ['ElevenLabs', 'https://elevenlabs.io/', 'The voice “Mr. Chen” for words and sentences. These recordings are only for use in this app.'],
  ['Hanzi Writer', 'https://github.com/chanind/hanzi-writer', 'Stroke order animation. MIT licence.'],
  ['Hanzi Writer data', 'https://github.com/chanind/hanzi-writer-data', 'Stroke shapes from Make Me a Hanzi and Arphic fonts. Arphic Public License.'],
  ['ts-fsrs', 'https://github.com/open-spaced-repetition/ts-fsrs', 'Calculates the time of the next review. MIT licence.'],
  ['Preact and idb', 'https://preactjs.com/', 'Screens and storage. MIT and ISC licences.'],
  ['Overpass', 'https://github.com/RedHatOfficial/Overpass', 'Font. SIL Open Font License.'],
  ['Pixelbolt', '#', 'I drew the city and the train with this tool. MIT licence.'],
];

/** Version, change log, credits and privacy. */
export function About() {
  return (
    <div class="content focus">
      <PageHead title="About Shangche" back={['me', 'Me']}><p>Version {VERSION}</p></PageHead>
      <p><span class="zh" lang="zh-Hans">上车</span> (shàng chē) means “get on the train”. The app is for short study times, for example on your way to work.</p>
      <section><h2>What is new</h2>{changes.map((c) => <div key={c.version}><h3>{c.version}, {c.date}</h3><ul class="plain">{c.changes.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</section>
      <section><h2>Your data</h2><p>Your progress stays in this browser. The app has no account, no server, no ads and no tracking. YouTube gets data from you only when you open a video. The device voice can use an online service of your device maker.</p></section>
      <section><h2>What to know about the content</h2>
        <ul class="plain"><li>The words, the Malay and the Japanese are not checked by a teacher yet. If something looks wrong, trust your teacher.</li><li>Words and sentences use a computer voice, “Mr. Chen” from ElevenLabs. The single syllables on the Tones page are from human speakers.</li><li>The practice checks are not official HSK tests.</li><li>Slang words have two sources each. You find them on the word card.</li></ul></section>
      <section><h2>Credits</h2><ul class="plain">{CREDITS.map(([name, url, text]) => <li key={name}>{url === '#' ? <b>{name}</b> : <a href={url} target="_blank" rel="noreferrer">{name}</a>}: {text}</li>)}</ul>
        <p><a href={asset('licences/software.txt')}>Licence texts of the software</a></p></section>
    </div>
  );
}
