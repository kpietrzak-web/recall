import { Box, Text, useInput } from 'ink';
import { useState } from 'react';
import { countWords } from '../../format.ts';
import type { Deck } from '../../store.ts';
import { useDeckState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu, type MenuItem } from '../components/Menu.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';

const NEW_DECK = 'new';

export function Decks() {
  const { store, deck: current, switchDeck, navigate } = useDeckState();
  const [isCreating, setIsCreating] = useState(false);

  useInput((_input, key) => {
    if (key.escape) {
      if (isCreating) setIsCreating(false);
      else navigate('home');
    }
  });

  function choose(deck: Deck): void {
    switchDeck(deck);
    navigate('home');
  }

  if (isCreating) {
    return (
      <Box flexDirection="column">
        <NewDeckForm onCreated={choose} />
        <KeyHints hints={[['Enter', 'next'], ['Esc', 'cancel']]} />
      </Box>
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
    <Box flexDirection="column">
      <Text dimColor>Choose the deck to work on:</Text>
      <Box marginTop={1}>
        <Menu
          items={items}
          initialIndex={decks.findIndex((deck) => deck.name === current.name)}
          onSelect={(name) => (name === NEW_DECK ? setIsCreating(true) : choose(store.findDeck(name)!))}
        />
      </Box>
      <KeyHints hints={[['Enter', 'choose'], ['n', 'new deck'], ['Esc', 'menu']]} />
    </Box>
  );
}
