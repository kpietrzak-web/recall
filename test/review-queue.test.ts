import { describe, expect, it } from 'vitest';
import { LOOP_SIZE, ReviewQueue } from '../src/review-queue.ts';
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

  it('brings a forgotten word back at the end of the session', () => {
    const queue = new ReviewQueue([card('um'), card('dois')]);
    const forgotten = queue.next()!;
    expect(queue.requeueIfDueSoon(forgotten, minutesFromNow(10), now)).toBe(true);
    expect([queue.next()?.word, queue.next()?.word]).toEqual(['dois', 'um']);
  });

  it('loops over 20 words, letting a new one in only when another leaves', () => {
    const words = Array.from({ length: LOOP_SIZE + 5 }, (_, index) => `word ${index + 1}`);
    const queue = new ReviewQueue(words.map(card));
    const forget = () => {
      const shown = queue.next()!;
      queue.requeueIfDueSoon(shown, minutesFromNow(1), now);
      return shown.word;
    };

    // Nothing remembered: the same 20 words go round in order.
    const round = words.slice(0, LOOP_SIZE);
    expect(Array.from({ length: LOOP_SIZE * 2 }, forget)).toEqual([...round, ...round]);

    // "word 1" is remembered, so exactly one waiting word takes its place.
    expect(queue.next()?.word).toBe('word 1');
    const nextRound = [...words.slice(1, LOOP_SIZE), `word ${LOOP_SIZE + 1}`];
    expect(Array.from({ length: LOOP_SIZE * 2 }, forget)).toEqual([...nextRound, ...nextRound]);
  });

  it('shrinks the loop once no words are waiting', () => {
    const queue = new ReviewQueue(Array.from({ length: LOOP_SIZE + 1 }, (_, index) => card(`word ${index + 1}`)));
    const forgotten = queue.next()!;
    queue.requeueIfDueSoon(forgotten, minutesFromNow(1), now);
    const rest = Array.from({ length: LOOP_SIZE + 1 }, () => queue.next()?.word);
    expect(rest[LOOP_SIZE - 1]).toBe('word 1'); // back after 19 others
    expect(rest[LOOP_SIZE]).toBe(`word ${LOOP_SIZE + 1}`);
    expect(queue.next()).toBeUndefined();
  });

  it('lets a remembered word go until its next review day', () => {
    const queue = new ReviewQueue([card('um')]);
    expect(queue.requeueIfDueSoon(queue.next()!, minutesFromNow(3 * 1440), now)).toBe(false);
    expect(queue.remaining).toBe(0);
  });
});
