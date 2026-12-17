import { describe, expect, it } from 'vitest';
import { BATCH_SIZE, ReviewQueue } from '../src/review-queue.ts';
import type { Card } from '../src/store.ts';

const now = new Date('2026-03-10T12:00:00Z');

function card(word: string): Card {
  return {
    id: word.length,
    deckId: 1,
    word,
    translation: '-',
    example: '',
    pronunciation: '',
    createdAt: now,
    schedule: { dueAt: now, intervalDays: 0, memory: null },
  };
}

function minutesFromNow(minutes: number) {
  return { dueAt: new Date(now.getTime() + minutes * 60_000), intervalDays: minutes / 1440, memory: null };
}

describe('ReviewQueue', () => {
  it('serves cards in the given order', () => {
    const queue = new ReviewQueue([card('um'), card('dois')]);
    expect(queue.next()?.word).toBe('um');
    expect(queue.remaining).toBe(1);
    expect(queue.next()?.word).toBe('dois');
    expect(queue.next()).toBeUndefined();
  });

  it('brings a forgotten word back at the end of its batch', () => {
    const queue = new ReviewQueue([card('um'), card('dois')]);
    const forgotten = queue.next()!;
    expect(queue.requeueIfDueSoon(forgotten, minutesFromNow(10), now)).toBe(true);
    expect([queue.next()?.word, queue.next()?.word]).toEqual(['dois', 'um']);
  });

  it('finishes a batch, forgotten words included, before starting the next', () => {
    const words = Array.from({ length: BATCH_SIZE + 5 }, (_, index) => `word ${index + 1}`);
    const queue = new ReviewQueue(words.map(card));
    expect(queue.batchCount).toBe(2);

    const forgotten = queue.next()!;
    queue.requeueIfDueSoon(forgotten, minutesFromNow(1), now);
    const restOfBatch = Array.from({ length: BATCH_SIZE }, () => queue.next()?.word);
    expect(restOfBatch).toEqual([...words.slice(1, BATCH_SIZE), 'word 1']);
    expect(queue.batchNumber).toBe(1);
    expect(queue.remaining).toBe(5);

    // Still not remembered: it stays in this batch until it is.
    queue.requeueIfDueSoon(forgotten, minutesFromNow(1), now);
    expect(queue.next()?.word).toBe('word 1');
    expect(queue.next()?.word).toBe(`word ${BATCH_SIZE + 1}`);
    expect(queue.batchNumber).toBe(2);
  });

  it('lets a remembered word go until its next review day', () => {
    const queue = new ReviewQueue([card('um')]);
    expect(queue.requeueIfDueSoon(queue.next()!, minutesFromNow(3 * 1440), now)).toBe(false);
    expect(queue.remaining).toBe(0);
  });
});
