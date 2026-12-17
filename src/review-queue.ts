import type { Schedule } from './scheduler/index.ts';
import type { Card } from './store.ts';

/**
 * Cards still to be shown in one review session.
 *
 * A word you forget is usually due again within minutes. Rather than making
 * you start a new session for it, it goes back to the end of the loop.
 *
 * The loop holds at most LOOP_SIZE words, so a forgotten one returns while it is
 * still fresh. Whenever a word leaves the loop, the next waiting one takes its place.
 */

export const RETRY_WITHIN_MINUTES = 20;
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

  /** Puts the card back in the loop if its new schedule makes it due again during this session. */
  requeueIfDueSoon(card: Card, schedule: Schedule, now: Date): boolean {
    const minutesUntilDue = (schedule.dueAt.getTime() - now.getTime()) / 60_000;
    if (minutesUntilDue > RETRY_WITHIN_MINUTES) return false;

    this.loop.push({ ...card, schedule });
    return true;
  }
}
