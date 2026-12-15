import { DefaultScheduler, Rating, type DefaultSchedulerCard } from 'ts-fsrs';
import type { Grade } from './grades.ts';
import type { Json, Schedule, Scheduler } from './scheduler.ts';

/**
 * FSRS (Free Spaced Repetition Scheduler) via the ts-fsrs library.
 *
 * Like Full Recall's neural network, FSRS models your forgetting curve and
 * schedules a review for when recall probability drops to the desired
 * retention (90% by default). FSRS has four buttons, so the 0–5 scale is
 * mapped onto them; see `toFsrsRating`.
 */

export interface FsrsOptions {
  /** Target probability of remembering a word on its review day, 0.7–0.99. */
  desiredRetention?: number;
  /** Spread long intervals randomly by a few percent, so cards added together don't stay clumped. */
  fuzz?: boolean;
}

type FsrsCard = DefaultSchedulerCard;

export async function createFsrsScheduler(options: FsrsOptions = {}): Promise<Scheduler> {
  const fsrs = await DefaultScheduler({
    desiredRetention: options.desiredRetention ?? 0.9,
    enableFuzz: options.fuzz ?? false,
  });

  return {
    name: 'fsrs',

    newSchedule(now) {
      return toSchedule(fsrs.newCard({ now }));
    },

    review(schedule, grade, now) {
      const card = fromMemory(schedule.memory);
      const { card: reviewed } = fsrs.review({ card, grade: toFsrsRating(grade), now });
      return toSchedule(reviewed);
    },
  };
}

/**
 * 0–2 → Again (forgotten), 3 → Hard, 4 → Good, 5 → Easy.
 *
 * This matches SM-2, where grades below 3 count as a failed recall.
 */
export function toFsrsRating(grade: Grade) {
  if (grade <= 2) return Rating.Again;
  if (grade === 3) return Rating.Hard;
  if (grade === 4) return Rating.Good;
  return Rating.Easy;
}

function toSchedule(card: FsrsCard): Schedule {
  return {
    dueAt: card.dueAt,
    intervalDays: card.scheduledDays,
    memory: toMemory(card),
  };
}

/** Dates become ISO strings, everything else is already plain data. */
function toMemory(card: FsrsCard): Json {
  return JSON.parse(JSON.stringify(card)) as Json;
}

function fromMemory(memory: Json): FsrsCard {
  const stored = memory as unknown as FsrsCard & { dueAt: string; lastReviewAt: string | null };
  return {
    ...stored,
    dueAt: new Date(stored.dueAt),
    lastReviewAt: stored.lastReviewAt ? new Date(stored.lastReviewAt) : null,
  };
}
