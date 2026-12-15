import { describe, expect, it } from 'vitest';
import { ReviewQueue } from '../src/review-queue.ts';
import { isSameAnswer } from '../src/review-session.ts';
import type { Card } from '../src/store.ts';

const now = new Date('2026-03-10T12:00:00Z');

function card(word: string): Card {
  return {
    id: word.length,
    deckId: 1,
    word,
    translation: '-',
    example: '',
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

  it('brings a forgotten word back at the end of the session', () => {
    const queue = new ReviewQueue([card('um'), card('dois')]);
    const forgotten = queue.next()!;
    expect(queue.requeueIfDueSoon(forgotten, minutesFromNow(10), now)).toBe(true);
    expect([queue.next()?.word, queue.next()?.word]).toEqual(['dois', 'um']);
  });

  it('lets a remembered word go until its next review day', () => {
    const queue = new ReviewQueue([card('um')]);
    expect(queue.requeueIfDueSoon(queue.next()!, minutesFromNow(3 * 1440), now)).toBe(false);
    expect(queue.remaining).toBe(0);
  });
});

describe('isSameAnswer', () => {
  it('ignores case, spaces and accents', () => {
    expect(isSameAnswer('  Voce ', 'você')).toBe(true);
    expect(isSameAnswer('dziekuje', 'dziękuję')).toBe(true);
    expect(isSameAnswer('kot', 'pies')).toBe(false);
  });
});
