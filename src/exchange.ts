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
  /** Words already in the deck whose progress in the file was newer, so it replaced the local one. */
  cardsUpdated: number;
  /** Words already in the deck and at least as up to date as in the file; left untouched. */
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

/**
 * Merges an export into the store. Runs in one transaction: all or nothing.
 *
 * New words are added. For a word that is already there, whichever side was
 * reviewed more recently wins: the file's schedule and wording replace the local
 * ones, and reviews missing locally are added. So exporting on one device and
 * importing on the other carries progress over in both directions.
 */
export function importCollection(store: Store, data: unknown): ImportSummary {
  const file = parseExportFile(data);
  const summary: ImportSummary = { decksCreated: 0, cardsAdded: 0, cardsUpdated: 0, cardsSkipped: 0 };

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
        const fields = {
          word: card.word,
          translation: card.translation,
          example: card.example,
          pronunciation: card.pronunciation ?? '',
        };
        const schedule = {
          dueAt: new Date(card.schedule.dueAt),
          intervalDays: card.schedule.intervalDays,
          memory: card.schedule.memory,
        };
        const reviews = card.reviews.map((review) => {
          if (!isGrade(review.grade)) throw new ImportError(`Invalid grade ${review.grade} for "${card.word}".`);
          return { grade: review.grade, reviewedAt: new Date(review.reviewedAt), intervalDays: review.intervalDays };
        });

        const local = store.findCard(deck.id, card.word);
        if (!local) {
          const added = store.addCard(deck.id, fields, schedule, new Date(card.createdAt));
          for (const review of reviews) store.insertReview(added.id, review);
          summary.cardsAdded++;
          continue;
        }

        const localReviews = store.listReviews(local.id);
        if (lastReviewTime(reviews) <= lastReviewTime(localReviews)) {
          summary.cardsSkipped++;
          continue;
        }
        const known = new Set(localReviews.map((review) => review.reviewedAt.getTime()));
        for (const review of reviews) {
          if (!known.has(review.reviewedAt.getTime())) store.insertReview(local.id, review);
        }
        store.updateWordFields(local.id, fields);
        store.updateSchedule(local.id, schedule);
        summary.cardsUpdated++;
      }
    }
  });

  return summary;
}

function lastReviewTime(reviews: Array<{ reviewedAt: Date }>): number {
  return Math.max(0, ...reviews.map((review) => review.reviewedAt.getTime()));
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
