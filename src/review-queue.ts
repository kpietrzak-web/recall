import { daysBetween } from './day.ts';
import type { Schedule } from './scheduler/index.ts';
import type { Card } from './store.ts';

/**
 * Cards still to be shown in one review session.
 *
 * A word still due today after grading (one you forgot) goes back to the end
 * of the loop; a word due tomorrow or later leaves it.
 *
 * The loop holds at most LOOP_SIZE words, so a forgotten one returns while it is
 * still fresh. Whenever a word leaves the loop, the next waiting one takes its place.
 */

export const LOOP_SIZE = 20;

export class ReviewQueue {
  private readonly loop: Card[] = [];
  private readonly waiting: Card[];

  constructor(dueCards: Card[]) {
    this.waiting = [...dueCards];
  }

  get remaining(): number {
    return this.loop.length + this.waiting.length;
  }

  next(): Card | undefined {
    this.loop.push(...this.waiting.splice(0, LOOP_SIZE - this.loop.length));
    return this.loop.shift();
  }

  /** Puts the card back in the loop if its new schedule still makes it due today. */
  requeueIfDueToday(card: Card, schedule: Schedule, now: Date): boolean {
    if (daysBetween(now, schedule.dueAt) > 0) return false;

    this.loop.push({ ...card, schedule });
    return true;
  }
}
