import type { Grade } from './grades.ts';

export const SCHEDULER_NAMES = ['fsrs', 'sm2'] as const;

export type SchedulerName = (typeof SCHEDULER_NAMES)[number];

/** Any value that survives a round trip through JSON. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * When a card is due, plus whatever the algorithm needs to remember about it.
 *
 * The rest of the app reads only `dueAt` and `intervalDays`. `memory` is
 * private to the scheduler that produced it and is stored as JSON.
 */
export interface Schedule {
  dueAt: Date;
  intervalDays: number;
  memory: Json;
}

/**
 * A spaced-repetition algorithm. Implementations are pure: same input, same
 * output, no I/O. This is the seam for swapping FSRS for SM-2 or anything else.
 */
export interface Scheduler {
  readonly name: SchedulerName;
  /** Schedule for a freshly added card: due right away. */
  newSchedule(now: Date): Schedule;
  /** Schedule after a review graded `grade` at time `now`. */
  review(schedule: Schedule, grade: Grade, now: Date): Schedule;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}
