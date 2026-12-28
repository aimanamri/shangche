const two = (n: number) => String(n).padStart(2, '0');

/** One study time that repeats each week. */
export interface Reminder {
  /** 0 is Sunday, as in JavaScript. */
  days: number[];
  /** Time in the form `07:30`. */
  time: string;
  minutes: number;
}

const NAMES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Makes a calendar file with an alarm for each study time.
 * The times have no time zone, so 07:30 stays 07:30 when you travel.
 */
export function calendarFile(reminders: Reminder[], url: string, now: Date): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const events = reminders.filter((r) => r.days.length > 0).flatMap((r, i) => {
    // The first event must be on one of the chosen days.
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    while (!r.days.includes(start.getDay())) start.setDate(start.getDate() + 1);
    const day = `${start.getFullYear()}${two(start.getMonth() + 1)}${two(start.getDate())}`;
    return [
      'BEGIN:VEVENT',
      `UID:shangche-${i}-${r.time.replace(':', '')}@shangche`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${r.time.replace(':', '')}00`,
      `DURATION:PT${r.minutes}M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${r.days.map((d) => NAMES[d]).join(',')}`,
      'SUMMARY:Mandarin with Shangche',
      `URL:${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:Mandarin with Shangche', 'END:VALARM',
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shangche//Study times//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
