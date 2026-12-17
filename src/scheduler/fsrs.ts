import { DefaultScheduler, Rating, type DefaultSchedulerCard } from 'ts-fsrs';
import { isFailedRecall, type Grade } from './grades.ts';
import { maxNextIntervalDays } from './gradual-growth.ts';
import { addDays, type Json, type Schedule, type Scheduler } from './scheduler.ts';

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
  /** Let intervals grow step by step, as in Full Recall (see gradual-growth.ts). On by default. */
  gradualGrowth?: boolean;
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
      if (isFailedRecall(grade)) return toSchedule(withInterval(reviewed, 0, now));
      if (options.gradualGrowth === false) return toSchedule(withInterval(reviewed, wholeDays(reviewed.scheduledDays), now));

      const limit = maxNextIntervalDays(
        { lastReviewAt: card.lastReviewAt, intervalDays: card.scheduledDays },
        grade,
        now,
      );
      return toSchedule(withInterval(reviewed, wholeDays(Math.min(reviewed.scheduledDays, limit)), now));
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

/**
 * FSRS would repeat a barely learned word after some minutes or hours. The app
 * plans in days: a forgotten word is for today again, a remembered one for
 * tomorrow at the earliest.
 */
function wholeDays(intervalDays: number): number {
  return Math.max(1, Math.round(intervalDays));
}

/**
 * Moves the review. FSRS copes with early and late reviews: its memory model
 * sees the real gap next time and updates stability accordingly.
 */
function withInterval(card: FsrsCard, intervalDays: number, now: Date): FsrsCard {
  return { ...card, scheduledDays: intervalDays, dueAt: addDays(now, intervalDays) };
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
