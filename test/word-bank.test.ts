import { describe, expect, it } from 'vitest';
import { openStore } from '../src/node-sqlite.ts';
import { createSm2Scheduler } from '../src/scheduler/sm2.ts';
import { bankProgress, nextBankWords, parseWordBank } from '../src/word-bank.ts';

const scheduler = createSm2Scheduler();
const bank = parseWordBank(
  'test',
  'a tiny bank',
  ['the\to; a', 'be\tser; estar', 'have\tter', 'go\tir', 'water\tágua'].join('\n'),
);

describe('word banks', () => {
  it('gives the next words in order, skipping the ones the deck already has', () => {
    const store = openStore(':memory:');
    const deck = store.createDeck('english', 'sm2');
    const add = (count: number) => {
      const words = nextBankWords(store, deck.id, bank, count);
      for (const word of words) store.addCard(deck.id, word, scheduler.newSchedule(new Date()));
      return words.map((word) => word.word);
    };

    expect(add(2)).toEqual(['the', 'be']);
    store.addCard(deck.id, { word: 'go', translation: 'ir', example: '', pronunciation: '' }, scheduler.newSchedule(new Date()));
    expect(add(2)).toEqual(['have', 'water']);
    expect(add(10)).toEqual([]);
    expect(bankProgress(store, deck.id, bank)).toEqual({ added: 5, total: 5 });
  });

  it('rejects a bank with incomplete lines', () => {
    expect(() => parseWordBank('broken', '', 'cat\tgato\ndog')).toThrow(/incomplete lines: 2/);
  });
});
