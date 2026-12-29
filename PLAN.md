# Mandarin learning PWA: implementation plan

Status on 2026-12-29: phases 1 to 9 are built from mockup A. The site is live, and phase 10 (weekly video task) runs each Sunday. Open: the check of the Malay and Japanese text. Plan date: 2026-12-28.

Working name: **Shangche 上车 (shàngchē)**, "get on the train or bus". You learn on your commute, so the name fits. In internet slang, 上车 can also mean "join in". You can change the name before phase 2.

## 1. What the research changed

| Finding | Effect on the app |
|---|---|
| The first HSK 3.0 exam was on 13 December 2026. The new totals are 300, 500 and 1,000 words for HSK 1, 2 and 3. | The app uses the new list, not the old 150 / 300 / 600 list. |
| The new HSK 1 lists 0 characters to write by hand. HSK 2 lists 100 and HSK 3 lists 250 (Wikipedia only). | Handwriting is optional at first. Typing and reading come first. |
| GitHub Pages has no server. | Your iPhone and your MacBook do not sync automatically. You move progress with a file. See section 6. |
| An iPhone web app cannot schedule a local notification. A push needs a server. | The app gives you a calendar file (.ics) with your study times. iPhone Calendar sends the reminder. |
| WebKit has an open bug for speech recognition on iOS 26 and 27 (bug 321436). | The app does not score your speech. You record yourself and compare it with the native audio. |
| Users report that iOS sometimes reads Mandarin text with a Cantonese voice. | Audio files come first. The iPhone voice is only a fallback. |
| Safari can delete site data after 7 days without use. WebKit says that Home Screen apps have their own counter. | The app asks you to add it to the Home Screen, asks for persistent storage, and reminds you to back up. |
| YouTube needs a connection. | The Watch section works online only. All other sections work offline. |

### Kunkwan
- The path has six levels. It starts with Foundation (1 month, Pinyin and basic Mandarin) and Beginner (3 months).
- Classes are live online, in Malay and English. Kunkwan says that it is an HSK test centre.
- I did not find a price, the class size, or a map from its levels to HSK levels. Its learner numbers are its own claims.
- Ask Kunkwan these questions: Do you teach the new HSK 3.0 list? How many students are in one class? What does a level cost?
- The app has a **My class** deck. You add the words from each lesson, and they go into your reviews.

### Learning order
Pronunciation, then core words, then short conversations. Your pasted text gives this order, and the text is from the Kunkwan blog. I will write new text and not copy it.

One small study (1999, eight learners) found a 21% increase in tone accuracy after eight sessions in two weeks. Later studies give mixed results. Thus the app has short daily tone practice, but it makes no promise about results.

## 2. Sections

Phone: five bottom tabs. Desktop: a side bar and a wider layout.

| Tab | Contents |
|---|---|
| **Today** | Minutes against today's goal, streak, cards due, next lesson, one slang word |
| **Learn** | Tones and Pinyin, 17 topics, HSK 1 to 3 lists, typing setup |
| **Review** | Flashcards, listening quiz, tone quiz, typing quiz, My class deck |
| **Watch** | YouTube links by level; Malaysian and Singaporean slang; China internet slang |
| **Me** | Level, badges, monthly recap, settings, backup, About |

### Word and phrase card
- Hanzi with Pinyin above it (HTML `<ruby>`, the same method as furigana). You can hide the Pinyin.
- One meaning language at a time: English, casual Malay, or Japanese. One tap changes it.
- An audio button at normal speed and slow speed.
- Tap a character: the stroke order plays automatically. Then you can trace it with your finger.
- **Japanese bridge**: the related kanji, and a warning for false friends. Example: 手纸 (shǒuzhǐ) is toilet paper, not a letter (手紙).

### Topics (17)
Greetings; numbers 1 to 10, tens, hundreds, thousands; places; directions; likes and dislikes; shops; ordering; food; drinks; seasons; time; family and people; brands; clothes; sports; everyday verbs; Malaysian places.

- Each topic has 15 to 30 entries and one short conversation.
- The ordering topic includes food needs such as 清真 (qīngzhēn, halal), no pork, no spice, and allergies.
- Malaysian places start with names that I found on Wikipedia: 蕉赖 (Cheras), 安邦 (Ampang), 加影 (Kajang), 芙蓉 (Seremban), 亚庇 (Kota Kinabalu).

### Tones and Pinyin
- Four tones and the neutral tone, with a drawn pitch line for each tone and one example set.
- Tone changes: two third tones together, 不 (bù), and 一 (yī).
- Sounds that are difficult for beginners: zh/ch/sh and j/q/x, z/c/s, ü. Comparisons use Japanese and Malay sounds.

### Typing setup
- iPhone, Mac and Windows steps from Apple and Microsoft pages. On a Mac, type `v` for ü (Apple page).
- The page includes a practice box. TODO: check the iPhone Pinyin steps in the iOS Simulator, because the Apple page did not name the Pinyin keyboard.

### Slang
- Each entry has Hanzi, Pinyin, meaning, origin (Hokkien, Cantonese, Malay, English), an example and a politeness mark.
- Examples from the sources: 巴刹 (bāshā, market), 德士 (déshì, taxi), 几时 (jǐshí, when), 怕输 (pàshū, kiasu).
- An entry needs two sources. One source gave spellings that look wrong to me, so I will not use a single source.
- I added China internet slang, because you want to understand memes.

## 3. Habit system

These numbers are design choices. All of them are in one config file.

- **Daily goal**: separate minutes for weekdays and weekends. The start values are 20 and 40.
- **Study timer**: it counts only when the app is visible and you did something in the last 60 seconds.
- **Streak**: a day counts when you complete the goal. Every 7 days you earn one rest day, to a maximum of 2. A day ends at 03:00.
- **Points**: correct review 2, new word 5, conversation 20, daily goal 30. A daily limit prevents empty point collection.
- **Levels**: each level is a station on your line. Badges are for streaks, words, tones, topics and HSK progress.
- **Review timing**: the FSRS method, which Anki also has. New words start at 10 a day.
- **HSK check**: a practice quiz for each level. The app says clearly that it is not an official test.
- **Monthly recap**: story cards with minutes, new words, longest streak, hardest word, weakest tone and best study hour. You can save a card as an image. All data stays on your device.

## 4. Design

The website skill needs two mockups before the full build. Both use a Coolors trending palette.

| | Mockup A: Train line | Mockup B: Kopitiam street |
|---|---|---|
| Structure | A vertical line map. Each topic is a station. | A street that you scroll sideways. Each topic is a shop. |
| Icons | Transit signs, simple solid shapes | Pixel art objects |
| Palette | Refreshing Summer Fun: `8ECAE6 219EBC 023047 FFB703 FB8500` | Fresh Greens: `386641 6A994E A7C957 F2E8CF BC4749` |
| Movement when idle | A pixel train crosses the city. The sky follows your local time. | Steam, signs that swing, a cat, people who walk |

My recommendation is A. It fits the commute, shows progress clearly, and is easier to use with one hand.

- Contrast is measured. In A, navy on sky blue is 7.74:1 and navy on yellow is 7.93:1. White on orange is only 2.48:1, so I will not use it for text.
- The theme has three settings: device, light, dark.
- Each control has a hover, focus and press state. iPhone has no hover, so the press state does the same job.
- Idle animations stop when the app is hidden. They also stop when "Reduce Motion" is on.
- Pixelbolt makes the train, the badges, the scenes and the celebration effects. A test GIF took 0.13 seconds. Its largest animation frame is 256 x 256 pixels.
- Chinese text has the `zh-Hans` language mark. Without it, a device that prefers Japanese can show Japanese character shapes.

## 5. Technical design

| Part | Choice | Reason |
|---|---|---|
| App | TypeScript, Vite, Preact | Small components and type checks. Types are like Python type hints with mypy. |
| Storage | IndexedDB with `idb` | It is like a small SQLite file in the browser. |
| Reviews | `ts-fsrs` | Maintained FSRS library |
| Strokes | `hanzi-writer` | Stroke animation and tracing |
| Content tools | Python with `uv` | You know Python. The scripts check and build all word files. |
| Service worker | Written by hand | See the security result below. |
| Tests | Vitest, Playwright, pytest | Logic, browser (WebKit and Chromium), content |

```text
shangche/
  content/        topics, slang, videos, hsk (JSON that you can edit)
  tools/          Python: check, build, font subset, audio
  art/            Pixelbolt recipes
  src/
    core/         reviews, goals, streak, points, recap (no screen code)
    data/         storage, backup, migrations
    ui/           shared components and design tokens
    pages/        one folder for each section
  public/         icons, audio, stroke data
  tests/
```

**To add a topic**, you add one JSON file. You do not change app code.

### Data sources

| Data | Source | Licence | Measured |
|---|---|---|---|
| HSK words | drkameleon/complete-hsk-vocabulary, "newest" list | MIT; meanings appear to come from CC-CEDICT (CC BY-SA) | 294 / 491 / 978 words |
| Stroke order | hanzi-writer-data | Arphic Public License | 653 of 653 characters, 0.6 MB compressed |
| Word audio | hugolpz/audio-cmn, human voices | CC BY-SA 4.0 (README) | 895 of 978 words, 3.7 MB |
| Tone audio | hugolpz/audio-cmn | CC BY-SA 4.0 (README) | 1,707 syllables, 7.8 MB |
| Word and phrase audio | ElevenLabs, voice Mr. Chen (your choice, 2026-12-29). It replaces Kokoro and the word audio above. | ElevenLabs terms: only inside the app, not as single files | `eleven_v3` in lists. One take: about 75% of the single characters had a clear tone. After a choice from several takes: 345 of 355 |

- The HSK list has 22 fewer words than the official total. I will compare it with the official PDF and explain each difference.
- Licence credits go on the About page.
- I write the Malay, Japanese and phrase text. A script can check Pinyin format, but not natural language. Each entry has a `checked` mark. Please check the Malay and Japanese, and ask your Kunkwan teacher about the Mandarin.

### Offline and size
- First install: the app, tones, all topics, stroke data and HSK 1 audio. Target: less than 15 MB.
- HSK 2 and HSK 3 audio are separate downloads in Settings. A label shows that each pack is ready for offline use.
- Target for the first load: less than 150 KB of compressed JavaScript. CI fails above this limit.

### Security
- Package check today: 0 known vulnerabilities, 5 runtime packages, and one package with an install script (`fsevents`, optional, macOS only).
- I rejected `workbox-build`: the audit found 3 moderate problems in it and its dependencies.
- Pixelbolt is MIT with no dependencies. Its studio listens only on 127.0.0.1. I saw one `fetch` call, in the sprite player.
- A strict Content Security Policy goes in each page. No analytics, no login and no outside fonts.
- YouTube loads only after you tap a video.
- The app checks each backup file before it imports the file.
- CI uses the lockfile, `npm audit`, and actions with a fixed commit SHA.

## 6. Limits to accept

1. **No automatic sync.** You export a file on one device and import it on the other. The app merges the history and does not overwrite it. Automatic sync needs a server and a login. We can add that later.
2. **Shared storage area.** All sites on `aimanamri.github.io` share one browser storage area. I will use unique names and never clear the data of your other sites. Your own domain would separate them fully.
3. **Generated phrase audio can sound wrong.** You listen to 10 samples before I make all of them.
4. **Public repository.** Your progress is never in the repository.

## 7. YouTube links and the weekly update

- The links are in `content/videos.json` with level, topic, length and a one-line reason.
- I tested 8 channel names. These 6 returned a public feed with 15 recent videos: Mandarin Corner, Little Fox Chinese, ShuoshuoChinese, Everyday Chinese, Chinese Zero to Hero, Grace Mandarin Chinese. I will look for Malaysian channels and film clips from official channels.
- A Claude scheduled task runs each Sunday. It removes dead links, suggests new ones and opens a pull request. Nothing goes live until you approve it.
- I create this task after the site is live.

## 8. Phases

| Phase | Result | You decide |
|---|---|---|
| 1 | Two mockups with real content, light and dark, phone and desktop | Choose A or B |
| 2 | App base: layout, theme, storage, offline, tests, CI | |
| 3 | Content tools, HSK 1 to 3, 17 topics, slang | Check the Malay and Japanese; approve the audio samples |
| 4 | Learn: tones, topics, stroke order, typing setup | |
| 5 | Review, goals, timer, streak, points, badges | |
| 6 | Watch and slang sections | |
| 7 | Monthly recap, settings, backup, About with version and change log | |
| 8 | Pixelbolt art, idle movement, icons, social image | |
| 9 | Disclaimer (draft), sitemap, robots, llms.txt, full checks | Approve the repository and the release |
| 10 | Weekly video task | Approve the schedule |

My working time is about 10 to 15 minutes for phase 1. Phases 2 to 9 are about 2 to 3 hours in total. This is a rough estimate, and it does not include your reviews.

### Checks before release
- Widths: 375x812, 360x800, tablet, MacBook, and a 2560-pixel monitor. No sideways page scroll.
- Offline: install, turn off the network, then complete a lesson and a review.
- Logic: streak at the 03:00 limit, weekend goal, time zone change, backup merge.
- iOS Simulator. A test on your real iPhone is still necessary for audio and storage.

## 9. Defaults that I will use

| Question | Default |
|---|---|
| Name | Shangche 上车 |
| GitHub account | `aimanamri` (your choice, 2026-12-28) |
| Meaning language at first start | English |
| New packages | The packages in section 5 only |
| Word and phrase audio | ElevenLabs, voice Mr. Chen (your choice, 2026-12-29) |
| CI | One workflow for checks and one for the Pages deploy |

## 10. Sources

- HSK: [Wikipedia](https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi), [Laoshi](https://laoshi.io/hsk-3-0-vocabulary-list-download/), [Mandarin Bean](https://mandarinbean.com/new-hsk-vocabulary/)
- Kunkwan: [courses](https://kunkwan.com.my/mandarin-course/), [beginner guide](https://kunkwan.com.my/chinese-learning-as-a-beginner-in-malaysia-for-adults-2026/)
- iPhone storage: [WebKit 2023](https://webkit.org/blog/14403/updates-to-storage-policy/), [WebKit 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)
- iPhone speech and notifications: [WebKit bug 321436](https://bugs.webkit.org/show_bug.cgi?id=321436), [Cantonese voice report](https://developer.apple.com/forums/thread/772348), [Apple web push](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers.md)
- Hosting: [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- Tones: [1999 study](https://kuppl.ku.edu/sites/kuppl/files/documents/publications/Wang_Spence_Jongman_Sereno_training_JASA_1999.pdf), [talker variability study](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6690337/)
- Data: [HSK lists](https://github.com/drkameleon/complete-hsk-vocabulary), [audio-cmn](https://github.com/hugolpz/audio-cmn), [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data), [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)
- Slang and places: [Malaysian Mandarin](https://en.wikipedia.org/wiki/Malaysian_Mandarin), [Singaporean Mandarin](https://en.wikipedia.org/wiki/Singaporean_Mandarin), [蕉赖](https://zh.wikipedia.org/wiki/%E8%95%89%E8%B3%B4)
- Typing: [Mac Pinyin](https://support.apple.com/guide/chinese-input-method/pinyin-simplified-cimpys11836/mac), [Windows IME](https://support.microsoft.com/en-us/windows/microsoft-simplified-chinese-ime-9b962a3b-2fa4-4f37-811c-b1886320dd72)
- Colours: [Coolors trending palettes](https://coolors.co/palettes/trending)
