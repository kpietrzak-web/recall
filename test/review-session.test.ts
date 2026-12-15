import { describe, expect, it } from 'vitest';
import { isSameAnswer, ReviewSession } from '../src/review-session.ts';
import { createSm2Scheduler } from '../src/scheduler/sm2.ts';
import { Store } from '../src/store.ts';

const scheduler = createSm2Scheduler();
const now = new Date('2026-03-10T12:00:00Z');

function deckWith(words: string[]) {
  const store = new Store(':memory:');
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

  it('refuses to grade once the session is over', () => {
    const { store, deck } = deckWith([]);
    expect(() => new ReviewSession(store, scheduler, deck, undefined, now).grade(4, now)).toThrow();
  });
});

describe('isSameAnswer', () => {
  it('ignores case, spaces and accents', () => {
    expect(isSameAnswer('  Voce ', 'você')).toBe(true);
    expect(isSameAnswer('dziekuje', 'dziękuję')).toBe(true);
    expect(isSameAnswer('kot', 'pies')).toBe(false);
  });
});
