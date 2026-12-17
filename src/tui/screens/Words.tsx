import { Box, Text, useInput, useWindowSize } from 'ink';
import { useState } from 'react';
import { daysBetween } from '../../day.ts';
import { countWords, formatInterval } from '../../format.ts';
import { useDeckState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';

/** Lines taken by the header, the list's own title and the key hints. */
const RESERVED_LINES = 12;

/** Scrollable list of the deck's words, soonest review first, with delete. */
export function Words() {
  const { store, deck, navigate, refresh } = useDeckState();
  const { rows } = useWindowSize();
  const [selected, setSelected] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const cards = store.listCards(deck.id);
  const pageSize = Math.max(5, rows - RESERVED_LINES);
  const firstVisible = Math.min(Math.max(0, selected - Math.floor(pageSize / 2)), Math.max(0, cards.length - pageSize));
  const visible = cards.slice(firstVisible, firstVisible + pageSize);
  const current = cards[selected];

  useInput((input, key) => {
    if (confirmingDelete) {
      if (input === 'y' && current) {
        store.deleteCard(current.id);
        setSelected((index) => Math.max(0, Math.min(index, cards.length - 2)));
        refresh();
      }
      setConfirmingDelete(false);
      return;
    }

    if (key.escape) navigate('home');
    if (key.upArrow) setSelected((index) => Math.max(0, index - 1));
    if (key.downArrow) setSelected((index) => Math.min(cards.length - 1, index + 1));
    if (key.pageUp) setSelected((index) => Math.max(0, index - pageSize));
    if (key.pageDown) setSelected((index) => Math.min(cards.length - 1, index + pageSize));
    if ((input === 'x' || key.delete) && current) setConfirmingDelete(true);
  });

  if (cards.length === 0) {
    return (
      <Box flexDirection="column">
        <Text>The deck is empty. Add words from the menu.</Text>
        <KeyHints hints={[['Esc', 'menu']]} />
      </Box>
    );
  }

  const now = new Date();
  return (
    <Box flexDirection="column">
      <Text dimColor>
        {countWords(cards.length)}, soonest review first ({selected + 1}/{cards.length})
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {visible.map((card) => {
          const isSelected = card.id === current?.id;
          const daysUntilDue = daysBetween(now, card.schedule.dueAt);
          return (
            <Box key={card.id} gap={1}>
              <Text color="cyan">{isSelected ? '❯' : ' '}</Text>
              <Box width={24}>
                <Text bold={isSelected} wrap="truncate">
                  {card.word}
                </Text>
              </Box>
              <Box width={28}>
                <Text wrap="truncate">{card.translation}</Text>
              </Box>
              <Text dimColor>{daysUntilDue <= 0 ? 'due' : formatInterval(daysUntilDue)}</Text>
            </Box>
          );
        })}
      </Box>

      {confirmingDelete && current ? (
        <Box marginTop={1}>
          <Text color="red">Delete "{current.word}" and its history? (y/n)</Text>
        </Box>
      ) : (
        <KeyHints hints={[['↑↓', 'scroll'], ['x', 'delete'], ['Esc', 'menu']]} />
      )}
    </Box>
  );
}
