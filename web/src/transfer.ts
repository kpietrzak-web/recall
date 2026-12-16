import { exportCollection } from '../../src/exchange.ts';
import { countWords } from '../../src/format.ts';
import type { Store } from '../../src/store.ts';

export interface Outcome {
  text: string;
  isError: boolean;
}

/** Downloads a backup of all decks, words and progress as a JSON file. */
export function downloadExport(store: Store): Outcome {
  const now = new Date();
  const name = `bea-girl-backup-${now.toISOString().slice(0, 10)}.json`;
  const data = exportCollection(store, now);
  const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  URL.revokeObjectURL(link.href);
  const cards = data.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  return { text: `Saved a backup of ${countWords(cards)} to ${name} in your Downloads folder.`, isError: false };
}
