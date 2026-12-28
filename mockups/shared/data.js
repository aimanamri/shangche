// Real sample content for both mockups. Malay and Japanese text still needs a check by a person.

/**
 * Stations of the line (mockup A) or shops of the street (mockup B), in learning order. `done` is an example.
 * @type {{ id: string, check?: boolean, zh: [string, string][], en: string, ms: string, ja: string, done: number, total: number }[]}
 */
export const topics = [
  { id: 'tones', zh: [['声', 'shēng'], ['调', 'diào']], en: 'Tones', ms: 'Nada suara', ja: '声調', done: 12, total: 12 },
  { id: 'greetings', zh: [['问', 'wèn'], ['候', 'hòu']], en: 'Greetings', ms: 'Sapaan', ja: 'あいさつ', done: 16, total: 16 },
  { id: 'numbers', zh: [['数', 'shù'], ['字', 'zì']], en: 'Numbers', ms: 'Nombor', ja: '数字', done: 24, total: 24 },
  { id: 'family', zh: [['家', 'jiā'], ['人', 'rén']], en: 'Family and people', ms: 'Keluarga', ja: '家族', done: 20, total: 20 },
  { id: 'time', zh: [['时', 'shí'], ['间', 'jiān']], en: 'Time', ms: 'Masa', ja: '時間', done: 22, total: 22 },
  { id: 'verbs', zh: [['动', 'dòng'], ['词', 'cí']], en: 'Everyday verbs', ms: 'Kata kerja harian', ja: '日常の動詞', done: 28, total: 28 },
  { id: 'food', zh: [['食', 'shí'], ['物', 'wù']], en: 'Food', ms: 'Makanan', ja: '食べ物', done: 26, total: 26 },
  { id: 'drinks', zh: [['饮', 'yǐn'], ['料', 'liào']], en: 'Drinks', ms: 'Minuman', ja: '飲み物', done: 6, total: 18 },
  { id: 'ordering', zh: [['点', 'diǎn'], ['菜', 'cài']], en: 'Ordering', ms: 'Order makan', ja: '注文', done: 0, total: 20 },
  { id: 'shops', zh: [['商', 'shāng'], ['店', 'diàn']], en: 'Shops', ms: 'Kedai', ja: 'お店', done: 0, total: 18 },
  { id: 'places', zh: [['地', 'dì'], ['点', 'diǎn']], en: 'Places', ms: 'Tempat', ja: '場所', done: 0, total: 20 },
  { id: 'check1', check: true, zh: [['考', 'kǎo'], ['试', 'shì']], en: 'HSK 1 practice test', ms: 'Latihan ujian HSK 1', ja: 'HSK 1 模擬テスト', done: 0, total: 1 },
  { id: 'directions', zh: [['方', 'fāng'], ['向', 'xiàng']], en: 'Directions', ms: 'Arah', ja: '道案内', done: 0, total: 16 },
  { id: 'likes', zh: [['喜', 'xǐ'], ['好', 'hào']], en: 'Likes and dislikes', ms: 'Suka, tak suka', ja: '好き嫌い', done: 0, total: 15 },
  { id: 'clothes', zh: [['衣', 'yī'], ['服', 'fu']], en: 'Clothes', ms: 'Baju', ja: '服', done: 0, total: 20 },
  { id: 'seasons', zh: [['季', 'jì'], ['节', 'jié']], en: 'Seasons', ms: 'Musim', ja: '季節', done: 0, total: 15 },
  { id: 'sports', zh: [['运', 'yùn'], ['动', 'dòng']], en: 'Sports', ms: 'Sukan', ja: 'スポーツ', done: 0, total: 18 },
  { id: 'brands', zh: [['品', 'pǐn'], ['牌', 'pái']], en: 'Brands', ms: 'Jenama', ja: 'ブランド', done: 0, total: 24 },
  { id: 'malaysia', zh: [['马', 'mǎ'], ['来', 'lái'], ['西', 'xī'], ['亚', 'yà']], en: 'Malaysian places', ms: 'Tempat di Malaysia', ja: 'マレーシアの地名', done: 0, total: 30 },
  { id: 'check2', check: true, zh: [['考', 'kǎo'], ['试', 'shì']], en: 'HSK 2 practice test', ms: 'Latihan ujian HSK 2', ja: 'HSK 2 模擬テスト', done: 0, total: 1 },
];

/**
 * Words and phrases of the Drinks topic. `bridge` compares the word with Japanese or explains a tone change.
 * `audio` is a recorded file; without it, the device voice reads the word.
 * @type {{ id: string, phrase?: boolean, zh: [string, string][], en: string, ms: string, ja: string, hsk?: number, audio?: string, learnt?: boolean, bridge: string }[]}
 */
export const words = [
  { id: 'kafei', zh: [['咖', 'kā'], ['啡', 'fēi']], en: 'coffee', ms: 'kopi', ja: 'コーヒー', hsk: 2, audio: 'kafei', learnt: true, bridge: 'Japanese writes 珈琲. The characters are different, but the sound is close.' },
  { id: 'cha', zh: [['茶', 'chá']], en: 'tea', ms: 'teh', ja: 'お茶', hsk: 1, audio: 'cha', learnt: true, bridge: 'The same character as in Japanese: 茶.' },
  { id: 'shui', zh: [['水', 'shuǐ']], en: 'water', ms: 'air', ja: '水', hsk: 1, audio: 'shui', learnt: true, bridge: 'In Japanese, 水 is cold and お湯 is hot. In Chinese, 水 can be hot or cold. Hot water is 热水 (rèshuǐ).' },
  { id: 'niunai', zh: [['牛', 'niú'], ['奶', 'nǎi']], en: 'milk', ms: 'susu', ja: '牛乳', hsk: 1, audio: 'niunai', learnt: true, bridge: 'Japanese writes 牛乳. Chinese uses 奶 in place of 乳.' },
  { id: 'naicha', zh: [['奶', 'nǎi'], ['茶', 'chá']], en: 'milk tea', ms: 'teh susu', ja: 'ミルクティー', hsk: 2, learnt: true, bridge: 'You know 茶 already. 奶 adds the milk.' },
  { id: 'doujiang', zh: [['豆', 'dòu'], ['浆', 'jiāng']], en: 'soy milk', ms: 'air tauhu', ja: '豆乳', audio: 'doujiang', learnt: true, bridge: 'Japanese writes 豆乳. The first character is the same.' },
  { id: 'yibeikafei', phrase: true, zh: [['我', 'wǒ'], ['要', 'yào'], ['一', 'yì'], ['杯', 'bēi'], ['咖', 'kā'], ['啡', 'fēi']], en: 'I would like a cup of coffee.', ms: 'Nak kopi satu.', ja: 'コーヒーを一杯ください。', bridge: '一 is yī when it stands alone. Before 杯 it changes to yì.' },
  { id: 'shaotang', phrase: true, zh: [['少', 'shǎo'], ['糖', 'táng']], en: 'less sugar', ms: 'kurang manis', ja: '砂糖少なめ', bridge: '少 and 糖 have the same meaning in Japanese: few, sugar.' },
  { id: 'buyaobing', phrase: true, zh: [['不', 'bú'], ['要', 'yào'], ['冰', 'bīng']], en: 'no ice', ms: 'tak nak ais', ja: '氷なし', bridge: '不 is bù when it stands alone. Before a fourth tone it changes to bú.' },
  { id: 'dabao', phrase: true, zh: [['打', 'dǎ'], ['包', 'bāo']], en: 'take away', ms: 'bungkus, tapau', ja: '持ち帰り', bridge: 'You know this word already. Malaysian “tapau” is the Cantonese way to say 打包.' },
];

/**
 * Slang word of the day.
 * @type {{ id: string, zh: [string, string][], en: string, ms: string, ja: string, note: string }}
 */
export const slang = { id: 'basha', zh: [['巴', 'bā'], ['刹', 'shā']], en: 'market', ms: 'pasar', ja: '市場', note: 'From the Malay word pasar. In China, people say 菜市场 (càishìchǎng).' };

/**
 * Example progress. Goals and `minutes` are minutes for each day; `streak` is days.
 * @type {{ minutes: number, weekdayGoal: number, weekendGoal: number, streak: number, due: number, level: number }}
 */
export const progress = { minutes: 12, weekdayGoal: 20, weekendGoal: 40, streak: 6, due: 18, level: 7 };
