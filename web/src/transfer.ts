import { exportCollection, ImportError, importCollection } from '../../src/exchange.ts';
import { countWords } from '../../src/format.ts';
import type { Store } from '../../src/store.ts';

export interface Outcome {
  text: string;
  isError: boolean;
}

/** Downloads the whole collection as a JSON export file. */
export function downloadExport(store: Store): Outcome {
  const now = new Date();
  const name = `recall-${now.toISOString().slice(0, 10)}.json`;
  const data = exportCollection(store, now);
  const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  URL.revokeObjectURL(link.href);
  const cards = data.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  return { text: `Saved ${countWords(cards)} to ${name} in your Downloads folder.`, isError: false };
}

/** Asks for an export file and merges it into the store. */
export function pickAndImport(store: Store): Promise<Outcome | undefined> {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/json,.json' });
    input.addEventListener('cancel', () => resolve(undefined));
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      resolve(file ? await importFile(store, file) : undefined);
    });
    input.click();
  });
}

export async function importFile(store: Store, file: File): Promise<Outcome> {
  try {
    const summary = importCollection(store, JSON.parse(await file.text()));
    return {
      text: `New decks: ${summary.decksCreated}, added: ${countWords(summary.cardsAdded)}, updated: ${summary.cardsUpdated}, unchanged: ${summary.cardsSkipped}.`,
      isError: false,
    };
  } catch (error) {
    const reason =
      error instanceof ImportError ? error.message : error instanceof SyntaxError ? 'This is not a JSON file.' : String(error);
    return { text: `Nothing was imported. ${reason}`, isError: true };
  }
}
