import type { Store, WordFields } from './store.ts';
import { parseWordList } from './word-list.ts';

/**
 * A ready-made list of words, most useful first. Adding from a bank always
 * takes the next words in its order that the deck doesn't have yet, so after
 * adding 50 and then 50 more, the deck holds the bank's first 100 words.
 */
export interface WordBank {
  name: string;
  description: string;
  words: WordFields[];
}

/** Reads a bank in the word-list format (tab-separated: word, translation, example, pronunciation). */
export function parseWordBank(name: string, description: string, text: string): WordBank {
  const { words, invalidLines } = parseWordList(text);
  if (invalidLines.length > 0) throw new Error(`Word bank "${name}" has incomplete lines: ${invalidLines.join(', ')}.`);
  return { name, description, words };
}

/** How far the deck has got through the bank. */
export function bankProgress(store: Store, deckId: number, bank: WordBank): { added: number; total: number } {
  const inDeck = wordsInDeck(store, deckId);
  const added = bank.words.filter((word) => inDeck.has(word.word)).length;
  return { added, total: bank.words.length };
}

/** The next `count` words of the bank that the deck doesn't have yet, in the bank's order. */
export function nextBankWords(store: Store, deckId: number, bank: WordBank, count: number): WordFields[] {
  const inDeck = wordsInDeck(store, deckId);
  const next: WordFields[] = [];
  for (const word of bank.words) {
    if (next.length >= count) break;
    if (!inDeck.has(word.word)) next.push(word);
  }
  return next;
}

/** One query instead of one per bank word: banks have thousands of words. */
function wordsInDeck(store: Store, deckId: number): Set<string> {
  return new Set(store.listCards(deckId).map((card) => card.word));
}
