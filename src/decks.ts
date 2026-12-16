import type { Deck, Store } from './store.ts';

/** Settings key holding the name of the deck used when none is named. */
export const CURRENT_DECK_SETTING = 'current-deck';

/** The deck chosen with "use", or the first one there is, or none for an empty database. */
export function currentDeck(store: Store): Deck | undefined {
  const chosen = store.getSetting(CURRENT_DECK_SETTING);
  const deck = chosen ? store.findDeck(chosen) : undefined;
  if (deck) return deck;

  const [first] = store.listDecks();
  return first ? store.findDeck(first.name) : undefined;
}

export function setCurrentDeck(store: Store, deck: Deck): void {
  store.setSetting(CURRENT_DECK_SETTING, deck.name);
}
