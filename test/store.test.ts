import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSm2Scheduler } from '../src/scheduler/sm2.ts';
import { Store, type Deck } from '../src/store.ts';

const scheduler = createSm2Scheduler();
const now = new Date('2026-03-10T12:00:00Z');

let store: Store;
let deck: Deck;

beforeEach(() => {
  store = new Store(':memory:');
  deck = store.createDeck('portugalski', 'sm2', now);
});

afterEach(() => store.close());

function addWord(word: string, translation = '-', example = '') {
  return store.addCard(deck.id, { word, translation, example, pronunciation: '' }, scheduler.newSchedule(now), now);
}

describe('Store', () => {
  it('saves a card and reads it back unchanged', () => {
    store.addCard(
      deck.id,
      { word: 'obrigado', translation: 'dziękuję', example: 'Muito obrigado!', pronunciation: 'o-bri-GA-du' },
      scheduler.newSchedule(now),
      now,
    );
    const [card] = store.listCards(deck.id);
    expect(card).toMatchObject({
      word: 'obrigado',
      translation: 'dziękuję',
      example: 'Muito obrigado!',
      pronunciation: 'o-bri-GA-du',
    });
    expect(card?.schedule).toEqual(scheduler.newSchedule(now));
  });

  it('edits a word without touching its schedule', () => {
    const card = addWord('oi', 'hej');
    const fields = { word: 'oi', translation: 'hej, cześć', example: 'Oi!', pronunciation: 'OJ' };
    store.updateWordFields(card.id, fields);
    expect(store.listCards(deck.id)[0]).toMatchObject({ ...fields, schedule: card.schedule });
  });

  it('rejects the same word twice in one deck', () => {
    addWord('casa');
    expect(() => addWord('casa')).toThrow();
    expect(store.hasWord(deck.id, 'casa')).toBe(true);
  });

  it('returns only due cards, most overdue first', () => {
    const later = store.addCard(
      deck.id,
      { word: 'amanhã', translation: 'jutro', example: '', pronunciation: '' },
      { ...scheduler.newSchedule(now), dueAt: new Date('2026-03-11T12:00:00Z') },
    );
    store.addCard(
      deck.id,
      { word: 'ontem', translation: 'wczoraj', example: '', pronunciation: '' },
      { ...scheduler.newSchedule(now), dueAt: new Date('2026-03-01T12:00:00Z') },
    );
    addWord('hoje');

    expect(store.dueCards(deck.id, now).map((card) => card.word)).toEqual(['ontem', 'hoje']);
    expect(store.dueCards(deck.id, now, 1)).toHaveLength(1);
    expect(store.dueCards(deck.id, now).some((card) => card.id === later.id)).toBe(false);
  });

  it('records a review together with the new schedule', () => {
    const card = addWord('gato', 'kot');
    const next = scheduler.review(card.schedule, 4, now);
    store.recordReview(card.id, 4, next, now);

    expect(store.listCards(deck.id)[0]?.schedule).toEqual(next);
    expect(store.listReviews(card.id)).toEqual([{ grade: 4, reviewedAt: now, intervalDays: next.intervalDays }]);
  });

  it('counts cards per deck in the deck list', () => {
    addWord('um');
    addWord('dois');
    store.createDeck('angielski', 'fsrs', now);
    expect(store.listDecks(now).map(({ name, cardCount, dueCount }) => ({ name, cardCount, dueCount }))).toEqual([
      { name: 'angielski', cardCount: 0, dueCount: 0 },
      { name: 'portugalski', cardCount: 2, dueCount: 2 },
    ]);
  });

  it('computes deck statistics', () => {
    const remembered = addWord('sol', 'słońce');
    const forgotten = addWord('lua', 'księżyc');
    addWord('mar', 'morze');
    store.recordReview(remembered.id, 5, scheduler.review(remembered.schedule, 5, now), now);
    store.recordReview(forgotten.id, 1, scheduler.review(forgotten.schedule, 1, now), now);

    const stats = store.deckStats(deck.id, now);
    expect(stats).toMatchObject({ cardCount: 3, dueNow: 1, neverReviewed: 1, reviewedToday: 2, recentRecallRate: 0.5 });
    expect(stats.dueNextWeek.reduce((sum, count) => sum + count, 0)).toBe(3);
  });

  it('remembers settings', () => {
    expect(store.getSetting('current-deck')).toBeUndefined();
    store.setSetting('current-deck', 'portugalski');
    store.setSetting('current-deck', 'angielski');
    expect(store.getSetting('current-deck')).toBe('angielski');
  });
});
