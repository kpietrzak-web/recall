import { describe, expect, it } from 'vitest';
import { acceptedAnswers, isSameAnswer, ReviewSession } from '../src/review-session.ts';
import { createSm2Scheduler } from '../src/scheduler/sm2.ts';
import { openStore } from '../src/node-sqlite.ts';

const scheduler = createSm2Scheduler();
const now = new Date('2026-03-10T12:00:00Z');

function deckWith(words: string[]) {
  const store = openStore(':memory:');
  const deck = store.createDeck('portugalski', 'sm2', now);
  for (const word of words) store.addCard(deck.id, { word, translation: '-', example: '', pronunciation: '' }, scheduler.newSchedule(now), now);
  return { store, deck };
}

describe('ReviewSession', () => {
  it('walks through due words and saves every grade', () => {
    const { store, deck } = deckWith(['um', 'dois']);
    const session = new ReviewSession(store, scheduler, deck, undefined, now);

    expect(session.current?.word).toBe('um');
    expect(session.remaining).toBe(1);
    session.grade(4, now);
    expect(session.current?.word).toBe('dois');
    session.grade(5, now);

    expect(session.current).toBeUndefined();
    expect(session.reviewed).toBe(2);
    expect(session.gradeCounts).toMatchObject({ 4: 1, 5: 1 });
    expect(store.dueCards(deck.id, now)).toHaveLength(0);
  });

  it('respects the limit', () => {
    const { store, deck } = deckWith(['um', 'dois', 'três']);
    const session = new ReviewSession(store, scheduler, deck, 2, now);
    session.grade(4, now);
    session.grade(4, now);
    expect(session.current).toBeUndefined();
  });

  it('reports a finished batch only when another one follows', () => {
    const { store, deck } = deckWith(Array.from({ length: 21 }, (_, index) => `word ${index + 1}`));
    const session = new ReviewSession(store, scheduler, deck, undefined, now);
    const finished = Array.from({ length: 21 }, () => session.grade(4, now).finishedBatch);
    expect(finished.flatMap((batch, index) => (batch ? [[index + 1, batch]] : []))).toEqual([[20, 1]]);
    expect(session.current).toBeUndefined();
  });

  it('refuses to grade once the session is over', () => {
    const { store, deck } = deckWith([]);
    expect(() => new ReviewSession(store, scheduler, deck, undefined, now).grade(4, now)).toThrow();
  });
});

describe('acceptedAnswers', () => {
  it('splits alternatives and drops notes in parentheses', () => {
    expect(acceptedAnswers('hej, cześć (potocznie)')).toEqual(['hej', 'cześć']);
    expect(acceptedAnswers('wiedzieć; umieć')).toEqual(['wiedzieć', 'umieć']);
    expect(acceptedAnswers('ty / pan, pani')).toEqual(['ty', 'pan', 'pani']);
    expect(acceptedAnswers('być (cecha stała)')).toEqual(['być']);
  });
});

describe('isSameAnswer', () => {
  it('accepts any of the alternatives', () => {
    expect(isSameAnswer('cześć', 'hej, cześć (potocznie)')).toBe(true);
    expect(isSameAnswer('potocznie', 'hej, cześć (potocznie)')).toBe(false);
  });

  it('ignores case, spaces and accents', () => {
    expect(isSameAnswer('  Voce ', 'você')).toBe(true);
    expect(isSameAnswer('dziekuje', 'dziękuję')).toBe(true);
    expect(isSameAnswer('kot', 'pies')).toBe(false);
  });
});
