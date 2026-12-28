/** All numbers of the habit system. Change them here only. */
export const CONFIG = {
  /** Study goal in minutes. The user can change both in Settings. */
  weekdayGoal: 20,
  weekendGoal: 40,
  /** A study day ends at 03:00, so a late evening still counts for the same day. */
  dayEndsAt: 3,
  /** The timer stops when nothing happens for this time, in milliseconds. */
  idleAfter: 60_000,
  /** New words in one day. More words make more reviews on the next days. */
  newWordsPerDay: 10,
  lessonSize: 5,
  /** You earn one rest day after this many study days. */
  restDayEvery: 7,
  maxRestDays: 2,
  points: { review: 2, newWord: 5, talk: 20, dailyGoal: 30, dailyLimit: 400 },
  /** Part of the HSK check that must be correct, from 0 to 1. */
  testPass: 0.8,
  testSize: 20,
  /** The app asks for a backup after this many days. */
  backupEvery: 14,
} as const;

/** Stations of the long line on the Me page. Each level is the next city from Kuala Lumpur to Beijing. */
export const CITIES = [
  { zh: '吉隆坡', py: 'jí lóng pō', en: 'Kuala Lumpur', ms: 'Kuala Lumpur', ja: 'クアラルンプール' },
  { zh: '怡保', py: 'yí bǎo', en: 'Ipoh', ms: 'Ipoh', ja: 'イポー' },
  { zh: '槟城', py: 'bīng chéng', en: 'Penang', ms: 'Pulau Pinang', ja: 'ペナン' },
  { zh: '曼谷', py: 'màn gǔ', en: 'Bangkok', ms: 'Bangkok', ja: 'バンコク' },
  { zh: '昆明', py: 'kūn míng', en: 'Kunming', ms: 'Kunming', ja: '昆明' },
  { zh: '桂林', py: 'guì lín', en: 'Guilin', ms: 'Guilin', ja: '桂林' },
  { zh: '广州', py: 'guǎng zhōu', en: 'Guangzhou', ms: 'Guangzhou', ja: '広州' },
  { zh: '厦门', py: 'xià mén', en: 'Xiamen', ms: 'Xiamen', ja: 'アモイ' },
  { zh: '杭州', py: 'háng zhōu', en: 'Hangzhou', ms: 'Hangzhou', ja: '杭州' },
  { zh: '上海', py: 'shàng hǎi', en: 'Shanghai', ms: 'Shanghai', ja: '上海' },
  { zh: '南京', py: 'nán jīng', en: 'Nanjing', ms: 'Nanjing', ja: '南京' },
  { zh: '西安', py: 'xī ān', en: 'Xi’an', ms: 'Xi’an', ja: '西安' },
  { zh: '北京', py: 'běi jīng', en: 'Beijing', ms: 'Beijing', ja: '北京' },
] as const;
