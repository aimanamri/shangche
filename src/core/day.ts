import { CONFIG } from '../config';

/** A study day in the form `2026-12-28`. It uses the local clock of the device. */
export type DayKey = string;

const two = (n: number) => String(n).padStart(2, '0');

/**
 * Gives the study day of a moment, because a day ends at 03:00 and not at midnight.
 * @param at - Local time of the device.
 * @param endsAt - Hour when the day ends.
 */
export function dayKey(at: Date, endsAt: number = CONFIG.dayEndsAt): DayKey {
  // Go back through the calendar fields, so a clock change in summer has no effect.
  const d = new Date(at.getFullYear(), at.getMonth(), at.getDate() - (at.getHours() < endsAt ? 1 : 0), 12);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** Reads a day at noon UTC, so adding days never meets a clock change. */
const noon = (key: DayKey) => new Date(`${key}T12:00:00Z`);

/** Moves a day forward, or back with a negative number. */
export function addDays(key: DayKey, days: number): DayKey {
  const d = noon(key);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Tells if a study day is Saturday or Sunday, for the weekend goal. */
export const isWeekend = (key: DayKey): boolean => [0, 6].includes(noon(key).getUTCDay());

/** Gives the month of a day in the form `2026-12`. */
export const monthOf = (key: DayKey): string => key.slice(0, 7);

/** Lists all days of a month. */
export function daysInMonth(month: string): DayKey[] {
  const days: DayKey[] = [];
  for (let d = `${month}-01`; monthOf(d) === month; d = addDays(d, 1)) days.push(d);
  return days;
}
