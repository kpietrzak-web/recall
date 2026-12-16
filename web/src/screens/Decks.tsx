import { useState } from 'react';
import { countWords } from '../../../src/format.ts';
import type { Deck } from '../../../src/store.ts';
import { useDeckState } from '../app-state.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu, type MenuItem } from '../components/Menu.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';
import { useKeys } from '../use-keys.ts';

const NEW_DECK = 'new';

export function Decks() {
  const { store, deck: current, switchDeck, navigate } = useDeckState();
  const [isCreating, setIsCreating] = useState(false);

  useKeys((event) => {
    if (event.key !== 'Escape') return;
    if (isCreating) setIsCreating(false);
    else navigate('home');
  });

  function choose(deck: Deck): void {
    switchDeck(deck);
    navigate('home');
  }

  if (isCreating) {
    return (
      <>
        <NewDeckForm onCreated={choose} />
        <KeyHints hints={[['Enter', 'create'], ['Esc', 'cancel', () => setIsCreating(false)]]} />
      </>
    );
  }

  const decks = store.listDecks();
  const items: MenuItem<string>[] = [
    ...decks.map((deck) => ({
      value: deck.name,
      label: deck.name === current.name ? `${deck.name} (current)` : deck.name,
      hint: `${countWords(deck.cardCount)}, ${deck.dueCount} due · ${deck.scheduler}`,
    })),
    { value: NEW_DECK, label: '+ New deck', shortcut: 'n' },
  ];

  return (
    <>
      <p className="dim">Choose the deck to work on:</p>
      <div className="block">
        <Menu
          items={items}
          initialIndex={decks.findIndex((deck) => deck.name === current.name)}
          onSelect={(name) => (name === NEW_DECK ? setIsCreating(true) : choose(store.findDeck(name)!))}
        />
      </div>
      <KeyHints hints={[['Enter', 'choose'], ['n', 'new deck', () => setIsCreating(true)], ['Esc', 'menu', () => navigate('home')]]} />
    </>
  );
}
