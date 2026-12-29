# Shangche 上车

A Mandarin practice app for short study times, for example on the train. It is a static website that you can install. It works offline and has no account.

- 18 topics with words, Pinyin, meanings in English, Malay and Japanese, stroke order and a conversation
- HSK 1 to 3 word lists (HSK 3.0), with practice checks that are not official tests
- Reviews with spaced repetition, plus listening, tone and typing practice
- Slang from Malaysia, Singapore and the Chinese internet, with two sources for each word
- YouTube links by level, daily goal, streak, levels, stamps and a monthly recap

## Start

You need Node 26 and [uv](https://docs.astral.sh/uv/).

```bash
npm ci
```

```bash
npm run content
```

```bash
npm run dev
```

`npm run content` checks the files in `content/` and writes `public/data/`. Run it again after each change in `content/`.

The development server has no offline worker. To test offline use, run `npm run build` and then `npm run preview`.

## Checks

CI runs these commands. Run them before you push.

```bash
uv run ruff check && uv run ruff format --check && uv run pytest
```

```bash
npm run content && npm run build && uv run python -m tools.check_size && npm test
```

```bash
npm run test:browser
```

The browser tests need one download: `npx playwright install chromium webkit`.

## Where things are

| Path | What it has |
|---|---|
| `content/` | Words, conversations, slang, videos and recordings. Most changes are here. |
| `tools/` | Python: checks the content and builds the data files. |
| `src/core/` | Logic without a screen: days, streak, points, Pinyin, reviews, backup. |
| `src/data/` | Storage, content files and sound. |
| `src/pages/`, `src/ui/` | Screens and their parts (Preact, which is a small React). |
| `src/sw.js` | Offline worker. The build puts the file list in it. |
| `src/config.ts` | All numbers of the goals, points and levels. |
| `art/` | Scripts that draw the pixel art and the icons. |

## Common changes

- **Add a word:** add it to `content/topics/<topic>.json`. Write one Pinyin syllable for each character, with spaces: `kā fēi`.
- **Add slang:** add it to `content/slang.json` with two sources from different sites.
- **Add a video:** add it to `content/videos.json`.
- **Add recordings for new words and sentences:** run `uv run python -m tools.make_voice`. It needs `ffmpeg` and an ElevenLabs key in the variable `ELEVENLABS_API_KEY`. Without a recording, the app uses the voice of the device.
- **Move the site:** change `homepage` in `package.json`.
- **Release:** change `version` in `package.json` and add the changes to `src/changes.json`.

## Content licences

The syllable recordings are from [audio-cmn](https://github.com/hugolpz/audio-cmn) (CC BY-SA 4.0). Words and sentences use the voice "Mr. Chen" from ElevenLabs. These recordings are only for use in this app. The [ElevenLabs terms](https://elevenlabs.io/creative-terms) do not allow you to share them as single audio files. The stroke data uses the Arphic Public License. The About page has all credits, and `public/licences/` has the licence texts.
