import { describe, expect, it } from 'vitest';
import { exportCollection, ImportError, importCollection } from '../src/exchange.ts';
import { createSm2Scheduler } from '../src/scheduler/sm2.ts';
import { openStore } from '../src/node-sqlite.ts';
import type { Store } from '../src/store.ts';

const scheduler = createSm2Scheduler();
const now = new Date('2026-03-10T12:00:00Z');

function storeWithHistory(): Store {
  const store = openStore(':memory:');
  const deck = store.createDeck('portugalski', 'sm2', now);
  const card = store.addCard(
    deck.id,
    { word: 'saudade', translation: 'tęsknota', example: 'Tenho saudade de ti.', pronunciation: 'sał-DA-dżi' },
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

    const target = openStore(':memory:');
    expect(importCollection(target, throughJson(exported))).toEqual({
      decksCreated: 1,
      cardsAdded: 1,
      cardsUpdated: 0,
      cardsSkipped: 0,
    });
    expect(exportCollection(target, now)).toEqual(exported);
  });

  it('leaves words alone when the file is not newer', () => {
    const store = storeWithHistory();
    const summary = importCollection(store, throughJson(exportCollection(store, now)));
    expect(summary).toEqual({ decksCreated: 0, cardsAdded: 0, cardsUpdated: 0, cardsSkipped: 1 });
  });

  it('carries progress made on another device back, in both directions', () => {
    const mac = storeWithHistory();
    const chromebook = openStore(':memory:');
    importCollection(chromebook, throughJson(exportCollection(mac, now)));

    // Reviewed again on the Chromebook, a day later, with a fixed translation.
    const later = new Date(now.getTime() + 86_400_000);
    const deck = chromebook.findDeck('portugalski')!;
    const card = chromebook.findCard(deck.id, 'saudade')!;
    chromebook.updateWordFields(card.id, { ...card, translation: 'tęsknota; nostalgia' });
    chromebook.recordReview(card.id, 5, scheduler.review(card.schedule, 5, later), later);

    const summary = importCollection(mac, throughJson(exportCollection(chromebook, later)));
    expect(summary).toMatchObject({ cardsAdded: 0, cardsUpdated: 1, cardsSkipped: 0 });
    expect(exportCollection(mac, later)).toEqual(exportCollection(chromebook, later));

    // And the older Mac copy no longer overwrites the newer Chromebook one.
    expect(importCollection(chromebook, throughJson(exportCollection(storeWithHistory(), now)))).toMatchObject({
      cardsUpdated: 0,
      cardsSkipped: 1,
    });
  });

  it('still imports version 1 files, which had no pronunciation', () => {
    const exported = exportCollection(storeWithHistory(), now);
    const versionOne = {
      ...exported,
      version: 1,
      decks: exported.decks.map((deck) => ({
        ...deck,
        cards: deck.cards.map(({ pronunciation: _dropped, ...card }) => card),
      })),
    };

    const target = openStore(':memory:');
    importCollection(target, throughJson(versionOne));
    expect(target.listCards(target.findDeck('portugalski')!.id)[0]?.pronunciation).toBe('');
  });

  it('rejects a file that is not a recall export', () => {
    expect(() => importCollection(openStore(':memory:'), { hello: 'world' })).toThrow(ImportError);
  });

  it('refuses to mix algorithms within one deck and leaves the database untouched', () => {
    const exported = exportCollection(storeWithHistory(), now);
    const target = openStore(':memory:');
    target.createDeck('portugalski', 'fsrs', now);

    expect(() => importCollection(target, throughJson(exported))).toThrow(/uses the fsrs algorithm/);
    expect(target.listDecks(now)[0]?.cardCount).toBe(0);
  });
});
