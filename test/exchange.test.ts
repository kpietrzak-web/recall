import { describe, expect, it } from 'vitest';
import { exportCollection, ImportError, importCollection } from '../src/exchange.ts';
import { createSm2Scheduler } from '../src/scheduler/sm2.ts';
import { Store } from '../src/store.ts';

const scheduler = createSm2Scheduler();
const now = new Date('2026-03-10T12:00:00Z');

function storeWithHistory(): Store {
  const store = new Store(':memory:');
  const deck = store.createDeck('portugalski', 'sm2', now);
  const card = store.addCard(
    deck.id,
    { word: 'saudade', translation: 'tęsknota', example: 'Tenho saudade de ti.' },
    scheduler.newSchedule(now),
    now,
  );
  store.recordReview(card.id, 4, scheduler.review(card.schedule, 4, now), now);
  return store;
}

/** Simulates writing the export to a file and reading it back. */
function throughJson<T>(value: T): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe('export and import', () => {
  it('moves decks, schedules and review history to another database intact', () => {
    const source = storeWithHistory();
    const exported = exportCollection(source, now);

    const target = new Store(':memory:');
    expect(importCollection(target, throughJson(exported))).toEqual({ decksCreated: 1, cardsAdded: 1, cardsSkipped: 0 });
    expect(exportCollection(target, now)).toEqual(exported);
  });

  it('skips words that are already in the deck', () => {
    const store = storeWithHistory();
    const summary = importCollection(store, throughJson(exportCollection(store, now)));
    expect(summary).toEqual({ decksCreated: 0, cardsAdded: 0, cardsSkipped: 1 });
  });

  it('rejects a file that is not a recall export', () => {
    expect(() => importCollection(new Store(':memory:'), { hello: 'world' })).toThrow(ImportError);
  });

  it('refuses to mix algorithms within one deck and leaves the database untouched', () => {
    const exported = exportCollection(storeWithHistory(), now);
    const target = new Store(':memory:');
    target.createDeck('portugalski', 'fsrs', now);

    expect(() => importCollection(target, throughJson(exported))).toThrow(/używa algorytmu fsrs/);
    expect(target.listDecks(now)[0]?.cardCount).toBe(0);
  });
});
