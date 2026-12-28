import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CustomWord, Progress } from '../core/backup';
import type { DayRecord } from '../core/progress';
import type { Card } from '../core/srs';

interface Schema extends DBSchema {
  cards: { key: string; value: Card };
  days: { key: string; value: DayRecord };
  marks: { key: string; value: number };
  custom: { key: string; value: CustomWord };
  /** Settings and the name of this device. */
  kv: { key: string; value: unknown };
}

let database: Promise<IDBPDatabase<Schema>> | undefined;

/**
 * Opens the database one time. IndexedDB is like a small SQLite file in the browser.
 * The name starts with `shangche`, because all sites on the same github.io address share one storage area.
 */
export function db(): Promise<IDBPDatabase<Schema>> {
  database ??= openDB<Schema>('shangche', 1, {
    // Each later version adds its own `if (old < n)` block. Never change an old block.
    upgrade(d, old) {
      if (old < 1) {
        d.createObjectStore('cards', { keyPath: 'id' });
        d.createObjectStore('days', { keyPath: 'key' });
        d.createObjectStore('marks');
        d.createObjectStore('custom', { keyPath: 'zh' });
        d.createObjectStore('kv');
      }
    },
    // Another tab has a newer version. Close, so that tab can continue.
    blocking: (_current, _blocked, event) => (event.target as IDBDatabase).close(),
  });
  return database;
}

/** Reads all progress in one transaction. */
export async function readAll(): Promise<Progress> {
  const tx = (await db()).transaction(['cards', 'days', 'marks', 'custom']);
  const [cards, days, names, times, custom] = await Promise.all([
    tx.objectStore('cards').getAll(), tx.objectStore('days').getAll(),
    tx.objectStore('marks').getAllKeys(), tx.objectStore('marks').getAll(), tx.objectStore('custom').getAll(),
  ]);
  return { cards, days, marks: Object.fromEntries(names.map((n, i) => [n, times[i]!])), custom };
}

/** Writes all progress in one transaction. When one row fails, nothing changes. */
export async function writeAll(p: Progress): Promise<void> {
  const tx = (await db()).transaction(['cards', 'days', 'marks', 'custom'], 'readwrite');
  for (const c of p.cards) void tx.objectStore('cards').put(c);
  for (const d of p.days) void tx.objectStore('days').put(d);
  for (const [name, time] of Object.entries(p.marks)) void tx.objectStore('marks').put(time, name);
  for (const w of p.custom) void tx.objectStore('custom').put(w);
  await tx.done;
}

/** Deletes all progress and settings of this app only. */
export async function clearAll(): Promise<void> {
  const tx = (await db()).transaction(['cards', 'days', 'marks', 'custom', 'kv'], 'readwrite');
  await Promise.all([...tx.objectStoreNames].map((name) => tx.objectStore(name).clear()));
  await tx.done;
}
