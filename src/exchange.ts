import { isGrade, SCHEDULER_NAMES, type Json, type SchedulerName } from './scheduler/index.ts';
import type { Store } from './store.ts';

/**
 * Export and import of the whole collection as one JSON document.
 *
 * The file keeps scheduling state and review history, so importing it on
 * another machine continues exactly where you left off.
 */

export const EXPORT_FORMAT = 'recall-export';
export const EXPORT_VERSION = 2;

/** Older files still import; version 1 had no pronunciation. */
const SUPPORTED_VERSIONS: readonly number[] = [1, 2];

export interface ExportFile {
  format: typeof EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  decks: ExportedDeck[];
}

export interface ExportedDeck {
  name: string;
  scheduler: SchedulerName;
  createdAt: string;
  cards: ExportedCard[];
}

export interface ExportedCard {
  word: string;
  translation: string;
  example: string;
  /** Missing in version 1 files. */
  pronunciation?: string;
  createdAt: string;
  schedule: { dueAt: string; intervalDays: number; memory: Json };
  reviews: Array<{ grade: number; reviewedAt: string; intervalDays: number }>;
}

export interface ImportSummary {
  decksCreated: number;
  cardsAdded: number;
  /** Words already present in the target deck; they are left untouched. */
  cardsSkipped: number;
}

export function exportCollection(store: Store, now = new Date()): ExportFile {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    decks: store.listDecks(now).map((deck) => ({
      name: deck.name,
      scheduler: deck.scheduler,
      createdAt: deck.createdAt.toISOString(),
      cards: store.listCards(deck.id).map((card) => ({
        word: card.word,
        translation: card.translation,
        example: card.example,
        pronunciation: card.pronunciation,
        createdAt: card.createdAt.toISOString(),
        schedule: {
          dueAt: card.schedule.dueAt.toISOString(),
          intervalDays: card.schedule.intervalDays,
          memory: card.schedule.memory,
        },
        reviews: store.listReviews(card.id).map((review) => ({
          grade: review.grade,
          reviewedAt: review.reviewedAt.toISOString(),
          intervalDays: review.intervalDays,
        })),
      })),
    })),
  };
}

/** Merges an export into the store. Runs in one transaction: all or nothing. */
export function importCollection(store: Store, data: unknown): ImportSummary {
  const file = parseExportFile(data);
  const summary: ImportSummary = { decksCreated: 0, cardsAdded: 0, cardsSkipped: 0 };

  store.transaction(() => {
    for (const exported of file.decks) {
      let deck = store.findDeck(exported.name);
      if (!deck) {
        deck = store.createDeck(exported.name, exported.scheduler, new Date(exported.createdAt));
        summary.decksCreated++;
      } else if (deck.scheduler !== exported.scheduler) {
        throw new ImportError(
          `Deck "${deck.name}" uses the ${deck.scheduler} algorithm, but the file uses ${exported.scheduler}. ` +
            'Rename the deck in the file or import into an empty database.',
        );
      }

      for (const card of exported.cards) {
        if (store.hasWord(deck.id, card.word)) {
          summary.cardsSkipped++;
          continue;
        }
        const added = store.addCard(
          deck.id,
          {
            word: card.word,
            translation: card.translation,
            example: card.example,
            pronunciation: card.pronunciation ?? '',
          },
          {
            dueAt: new Date(card.schedule.dueAt),
            intervalDays: card.schedule.intervalDays,
            memory: card.schedule.memory,
          },
          new Date(card.createdAt),
        );
        for (const review of card.reviews) {
          if (!isGrade(review.grade)) throw new ImportError(`Invalid grade ${review.grade} for "${card.word}".`);
          store.insertReview(added.id, {
            grade: review.grade,
            reviewedAt: new Date(review.reviewedAt),
            intervalDays: review.intervalDays,
          });
        }
        summary.cardsAdded++;
      }
    }
  });

  return summary;
}

export class ImportError extends Error {
  override name = 'ImportError';
}

/** Checks the overall shape so a wrong file fails with a clear message, not halfway through. */
function parseExportFile(data: unknown): ExportFile {
  const file = data as Partial<ExportFile> | null;
  if (file?.format !== EXPORT_FORMAT) {
    throw new ImportError('This is not a recall export file.');
  }
  if (!SUPPORTED_VERSIONS.includes(file.version ?? 0)) {
    throw new ImportError(`Unsupported file version: ${file.version}. Supported: ${SUPPORTED_VERSIONS.join(', ')}.`);
  }
  if (!Array.isArray(file.decks)) {
    throw new ImportError('The file has no list of decks.');
  }
  for (const deck of file.decks) {
    if (typeof deck.name !== 'string' || !Array.isArray(deck.cards)) {
      throw new ImportError('A deck in the file has no name or no list of cards.');
    }
    if (!(SCHEDULER_NAMES as readonly string[]).includes(deck.scheduler)) {
      throw new ImportError(`Unknown algorithm "${deck.scheduler}" in deck "${deck.name}".`);
    }
  }
  return file as ExportFile;
}
