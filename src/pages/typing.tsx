import { useState } from 'preact/hooks';
import { matches } from '../core/pinyin';
import { shuffle } from '../core/quiz';
import { lib } from '../data/content';
import { Hanzi, Listen, Meaning, PageHead, Segmented } from '../ui/parts';
import { Strip } from '../ui/scene';

type Device = 'iphone' | 'mac' | 'windows';
const STEPS: Record<Device, { steps: string[]; tip: string; link: [string, string] }> = {
  iphone: {
    steps: ['Open Settings, then General, then Keyboard.', 'Tap Keyboards, then Add New Keyboard.', 'Pick Chinese, Simplified.', 'Pick Pinyin – QWERTY and tap Done.', 'In any app, hold the globe key and pick 简体拼音.'],
    tip: 'You already type Japanese, so this is the same idea: type the sound, then pick the characters. Type nihao and pick 你好.',
    link: ['Apple: add keyboards on iPhone', 'https://support.apple.com/guide/iphone/add-or-change-keyboards-iph73b71eb/ios'],
  },
  mac: {
    steps: ['Open System Settings, then Keyboard.', 'Next to Input Sources, click Edit, then the + button.', 'Pick Chinese, Simplified, then Pinyin – Simplified, and click Add.', 'Press Control and Space to change the input source.', 'Type nihao, then press Space to take 你好.'],
    tip: 'Type v for ü. For example, type nv for 女 (nǚ) and lv for 绿 (lǜ).',
    link: ['Apple: Pinyin – Simplified on Mac', 'https://support.apple.com/guide/chinese-input-method/pinyin-simplified-cimpys11836/mac'],
  },
  windows: {
    steps: ['Open Settings, then Time & language, then Language & region.', 'Click Add a language and pick Chinese (Simplified, China).', 'Install it. Microsoft Pinyin comes with it.', 'Press the Windows key and Space to change the keyboard.', 'Type nihao, then press Space or a number to pick the characters.'],
    tip: 'Type v for ü. Press Shift to change between Chinese and English letters.',
    link: ['Microsoft: Simplified Chinese IME', 'https://support.microsoft.com/en-us/windows/microsoft-simplified-chinese-ime-9b962a3b-2fa4-4f37-811c-b1886320dd72'],
  },
};
const mine = (): Device => (/iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : /Windows/.test(navigator.userAgent) ? 'windows' : 'mac');

/** Steps for a Chinese keyboard, and a box to try it. */
export function Typing() {
  const [device, setDevice] = useState<Device>(mine), guide = STEPS[device];
  const pick = () => shuffle(lib().topics.flatMap((t) => t.words).filter((w) => !w.phrase && w.zh.length <= 3))[0]!;
  const [word, setWord] = useState(() => lib().words.get('你好')!), [text, setText] = useState('');
  const hanzi = text.trim() === word.zh, letters = !hanzi && matches(text, word.zh, word.py);
  return (
    <>
      <Strip />
      <div class="content">
        <PageHead title="Type Chinese" back={['learn', 'Learn']} />
        <Segmented label="Your device" value={device} options={[['iphone', 'iPhone'], ['mac', 'Mac'], ['windows', 'Windows']]} onPick={setDevice} />
        <section><ol class="steps">{guide.steps.map((s) => <li key={s}>{s}</li>)}</ol><p class="note">{guide.tip}</p>
          <p class="soft">The names can be different in your version. <a href={guide.link[1]} target="_blank" rel="noreferrer">{guide.link[0]}</a></p></section>
        <section><h2>Try it here</h2>
          <p class="prompt left"><Hanzi zh={word.zh} py={word.py} /><Meaning of={word} /><Listen zh={word.zh} class="round" /></p>
          <label class="field">Type this word in Chinese<input type="text" lang="zh-Hans" value={text} autocomplete="off" autocapitalize="off" spellcheck={false} onInput={(e) => setText(e.currentTarget.value)} /></label>
          <p role="status">{hanzi ? 'Correct. Your keyboard works.' : letters ? 'The sound is correct. Now change to the Chinese keyboard and pick the characters.' : ' '}</p>
          <button type="button" class="secondary" onClick={() => { setWord(pick()); setText(''); }}>Another word</button>
        </section>
      </div>
    </>
  );
}
