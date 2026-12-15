import type { Schedule } from './scheduler/index.ts';
import type { Card } from './store.ts';

/**
 * Cards still to be shown in one review session.
 *
 * A word you forget is usually due again within minutes. Rather than making
 * you start a new session for it, it goes back to the end of the queue.
 */

export const RETRY_WITHIN_MINUTES = 20;

export class ReviewQueue {
  private readonly cards: Card[];

  constructor(dueCards: Card[]) {
    this.cards = [...dueCards];
  }

  get remaining(): number {
    return this.cards.length;
  }

  next(): Card | undefined {
    return this.cards.shift();
  }

  /** Puts the card back if its new schedule makes it due again during this session. */
  requeueIfDueSoon(card: Card, schedule: Schedule, now: Date): boolean {
    const minutesUntilDue = (schedule.dueAt.getTime() - now.getTime()) / 60_000;
    if (minutesUntilDue > RETRY_WITHIN_MINUTES) return false;

    this.cards.push({ ...card, schedule });
    return true;
  }
}
