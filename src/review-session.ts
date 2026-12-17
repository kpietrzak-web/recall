import { ReviewQueue } from './review-queue.ts';
import { GRADES, type Grade, type Schedule, type Scheduler } from './scheduler/index.ts';
import type { Card, Deck, Store } from './store.ts';

export interface GradeOutcome {
  schedule: Schedule;
  /** True when the word will be shown again later in this session. */
  comesBack: boolean;
  /** The number of the batch this grade completed, if another one follows. */
  finishedBatch: number | undefined;
}

/**
 * One sitting of reviews: which word is up, grading it, and the tally.
 * Knows nothing about the screen, so the UI only has to display it.
 */
export class ReviewSession {
  readonly gradeCounts: Record<Grade, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  private readonly store: Store;
  private readonly scheduler: Scheduler;
  private readonly queue: ReviewQueue;
  private currentCard: Card | undefined;

  constructor(store: Store, scheduler: Scheduler, deck: Deck, limit?: number, now = new Date()) {
    this.store = store;
    this.scheduler = scheduler;
    this.queue = new ReviewQueue(store.dueCards(deck.id, now, limit));
    this.currentCard = this.queue.next();
  }

  /** The word to show now; undefined once the session is over. */
  get current(): Card | undefined {
    return this.currentCard;
  }

  /** Words still waiting after the current one. */
  get remaining(): number {
    return this.queue.remaining;
  }

  /** The current batch, counting from 1. */
  get batchNumber(): number {
    return this.queue.batchNumber;
  }

  get batchCount(): number {
    return this.queue.batchCount;
  }

  get reviewed(): number {
    return GRADES.reduce<number>((sum, grade) => sum + this.gradeCounts[grade], 0);
  }

  /** Saves the grade for the current word and moves on to the next one. */
  grade(grade: Grade, now = new Date()): GradeOutcome {
    const card = this.currentCard;
    if (!card) throw new Error('No word to grade: the session is over.');

    const schedule = this.scheduler.review(card.schedule, grade, now);
    this.store.recordReview(card.id, grade, schedule, now);
    this.gradeCounts[grade]++;

    const comesBack = this.queue.requeueIfDueSoon(card, schedule, now);
    const batch = this.queue.batchNumber;
    this.currentCard = this.queue.next();
    const finishedBatch = this.queue.batchNumber > batch ? batch : undefined;
    return { schedule, comesBack, finishedBatch };
  }
}

/**
 * True when the typed answer matches any accepted translation.
 * Ignores case, surrounding spaces and accents, so "voce" matches "você".
 */
export function isSameAnswer(typed: string, translation: string): boolean {
  const answer = normalize(typed);
  return acceptedAnswers(translation).some((accepted) => normalize(accepted) === answer);
}

/**
 * Alternatives are separated by `;`, `,` or `/`; notes in parentheses are
 * not part of the answer. "hej, cześć (potocznie)" accepts "hej" and "cześć".
 */
export function acceptedAnswers(translation: string): string[] {
  return translation
    .replace(/\([^)]*\)/g, '')
    .split(/[;,/]/)
    .map((answer) => answer.trim())
    .filter((answer) => answer !== '');
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLocaleLowerCase('pl');
}
