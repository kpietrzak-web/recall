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
        <KeyHints hints={[['Enter', 'dalej'], ['Esc', 'anuluj']]} />
      </Box>
    );
  }

  const decks = store.listDecks();
  const items: MenuItem<string>[] = [
    ...decks.map((deck) => ({
      value: deck.name,
      label: deck.name === current.name ? `${deck.name} (bieżąca)` : deck.name,
      hint: `${countWords(deck.cardCount)}, do powtórki ${deck.dueCount} · ${deck.scheduler}`,
    })),
    { value: NEW_DECK, label: '+ Nowa talia', shortcut: 'n' },
  ];

  return (
    <Box flexDirection="column">
      <Text dimColor>Wybierz talię, na której chcesz pracować:</Text>
      <Box marginTop={1}>
        <Menu
          items={items}
          initialIndex={decks.findIndex((deck) => deck.name === current.name)}
          onSelect={(name) => (name === NEW_DECK ? setIsCreating(true) : choose(store.findDeck(name)!))}
        />
      </Box>
      <KeyHints hints={[['Enter', 'wybierz'], ['n', 'nowa talia'], ['Esc', 'menu']]} />
    </Box>
  );
}
