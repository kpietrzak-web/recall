import type { Schedule } from './scheduler/index.ts';
import type { Card } from './store.ts';

/**
 * Cards still to be shown in one review session.
 *
 * A word you forget is usually due again within minutes. Rather than making
 * you start a new session for it, it goes back to the end of its batch.
 * Batches are small, so it returns while it is still fresh, and the next batch
 * starts only once every word in this one is done.
 */

export const RETRY_WITHIN_MINUTES = 20;
export const BATCH_SIZE = 20;

export class ReviewQueue {
  readonly batchCount: number;
  private readonly waiting: Card[];
  private batch: Card[] = [];
  private currentBatch = 0;

  constructor(dueCards: Card[]) {
    this.waiting = [...dueCards];
    this.batchCount = Math.ceil(dueCards.length / BATCH_SIZE);
  }

  /** Cards still to come, in this batch and the later ones. */
  get remaining(): number {
    return this.batch.length + this.waiting.length;
  }

  /** The batch being served, counting from 1; 0 before the first card. */
  get batchNumber(): number {
    return this.currentBatch;
  }

  next(): Card | undefined {
    if (this.batch.length === 0 && this.waiting.length > 0) {
      this.batch = this.waiting.splice(0, BATCH_SIZE);
      this.currentBatch++;
    }
    return this.batch.shift();
  }

  /** Puts the card back in the current batch if its new schedule makes it due again during this session. */
  requeueIfDueSoon(card: Card, schedule: Schedule, now: Date): boolean {
    const minutesUntilDue = (schedule.dueAt.getTime() - now.getTime()) / 60_000;
    if (minutesUntilDue > RETRY_WITHIN_MINUTES) return false;

    this.batch.push({ ...card, schedule });
    return true;
  }
}
