import type { Grade } from './grades.ts';
import { DAY_MS } from './scheduler.ts';

/**
 * Keeps intervals growing step by step, the way Full Recall does.
 *
 * Left alone, FSRS trusts a single grade a lot: a new word graded 5 can jump
 * straight to two months. Here a word has to earn long intervals: the first
 * review gives at most a day or two, and each later interval can be at most
 * three times the previous one. Five 5s in a row: 2, 6, 18, 54, 162 days.
 */

export const FIRST_INTERVAL_DAYS = { atGrade5: 2, otherwise: 1 } as const;
export const MAX_GROWTH_FACTOR = 3;

export interface PreviousReview {
  /** When the word was last reviewed; null if this is its first review. */
  lastReviewAt: Date | null;
  /** The interval that was scheduled after that review, in days. */
  intervalDays: number;
}

export function maxNextIntervalDays(previous: PreviousReview, grade: Grade, now: Date): number {
  const firstInterval = grade === 5 ? FIRST_INTERVAL_DAYS.atGrade5 : FIRST_INTERVAL_DAYS.otherwise;
  if (previous.lastReviewAt === null) return firstInterval;

  // A word reviewed late has proven it lasts longer than planned, so count the real gap.
  const elapsedDays = (now.getTime() - previous.lastReviewAt.getTime()) / DAY_MS;
  const provenInterval = Math.max(previous.intervalDays, elapsedDays);
  return Math.max(firstInterval, provenInterval * MAX_GROWTH_FACTOR);
}
