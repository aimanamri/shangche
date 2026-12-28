import { DefaultScheduler, Rating } from 'ts-fsrs';

/**
 * Review state of one word. The FSRS method uses all fields.
 * Think of it as a Python dataclass that `rate` replaces after each review.
 */
export interface Card {
  /** The Hanzi. One word has one card, also when it is in a topic and in HSK. */
  id: string;
  dueAt: Date;
  lastReviewAt: Date | null;
  stability: number;
  stabilityFast: number;
  difficulty: number;
  state: number;
  scheduleStatus: string;
  reps: number;
  lapses: number;
  scheduledDays: number;
  learningStep: number;
}
/** 1 Again, 2 Hard, 3 Good, 4 Easy. */
export type Grade = 1 | 2 | 3 | 4;

const scheduler = await DefaultScheduler({ desiredRetention: 0.9, enableFuzz: true });
const grades = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good, 4: Rating.Easy } as const;

type SchedulerCard = Parameters<typeof scheduler.review>[0]['card'];

/** Starts a card for a new word. */
export function newCard(id: string, now: Date): Card {
  const { cardId: _unused, ...card } = scheduler.newCard({ now });
  return { ...card, id } as unknown as Card;
}

/** Plans the next review from the answer. It returns a new card and does not change the old one. */
export function rate(card: Card, grade: Grade, now: Date): Card {
  const { cardId: _unused, ...next } = scheduler.review({ card: { ...card, cardId: card.id } as unknown as SchedulerCard, grade: grades[grade], now }).card;
  return { ...next, id: card.id } as unknown as Card;
}

/** Lists the cards to review now. The oldest one comes first. */
export const due = (cards: Iterable<Card>, now: Date): Card[] =>
  [...cards].filter((c) => c.dueAt <= now).sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
