import initSqlJs from 'sql.js';
import { describe, expect, it, vi } from 'vitest';
import { exportCollection, importCollection } from '../../src/exchange.ts';
import { openStore } from '../../src/node-sqlite.ts';
import { createSm2Scheduler } from '../../src/scheduler/sm2.ts';
import { Store } from '../../src/store.ts';
import { sqlJsDatabase } from '../src/sqljs-database.ts';

const SQL = await initSqlJs();
const scheduler = createSm2Scheduler();
const now = new Date('2026-12-15T12:00:00Z');

describe('the store on sql.js (the web app database)', () => {
  it('runs the same queries as on node:sqlite', () => {
    const store = new Store(sqlJsDatabase(new SQL.Database()));
    const deck = store.createDeck('portuguese', 'sm2', now);
    const card = store.addCard(
      deck.id,
      { word: 'olá', translation: 'cześć', example: '', pronunciation: 'o-LA' },
      scheduler.newSchedule(now),
      now,
    );
    store.recordReview(card.id, 4, scheduler.review(card.schedule, 4, now), now);

    expect(store.findCard(deck.id, 'olá')).toMatchObject({ word: 'olá', pronunciation: 'o-LA' });
    expect(store.listReviews(card.id)).toMatchObject([{ grade: 4 }]);
    expect(store.deckStats(deck.id, now)).toMatchObject({ cardCount: 1, reviewedToday: 1, dueNow: 0 });

    // An export from the web app imports into the terminal app unchanged.
    const terminal = openStore(':memory:');
    importCollection(terminal, JSON.parse(JSON.stringify(exportCollection(store, now))));
    expect(exportCollection(terminal, now)).toEqual(exportCollection(store, now));
  });

  it('reports writes, so the browser copy gets saved, but not reads', () => {
    const onWrite = vi.fn();
    const store = new Store(sqlJsDatabase(new SQL.Database(), onWrite));
    const deck = store.createDeck('portuguese', 'sm2', now);

    onWrite.mockClear();
    store.listCards(deck.id);
    store.deckStats(deck.id, now);
    expect(onWrite).not.toHaveBeenCalled();

    store.setSetting('current-deck', 'portuguese');
    expect(onWrite).toHaveBeenCalled();
  });

  it('keeps everything after the database is saved and opened again', () => {
    const db = new SQL.Database();
    const store = new Store(sqlJsDatabase(db));
    const deck = store.createDeck('portuguese', 'sm2', now);
    store.addCard(deck.id, { word: 'sim', translation: 'tak', example: '', pronunciation: '' }, scheduler.newSchedule(now), now);

    const reopened = new Store(sqlJsDatabase(new SQL.Database(db.export())));
    expect(reopened.listCards(reopened.findDeck('portuguese')!.id)).toMatchObject([{ word: 'sim' }]);
  });
});
