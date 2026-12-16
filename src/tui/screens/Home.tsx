import { Box, useApp, useInput } from 'ink';
import { countWords, formatDayLabel } from '../../format.ts';
import { useDeckState, type Screen } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu, type MenuItem } from '../components/Menu.tsx';

type Choice = Screen | 'quit';

export function Home() {
  const { store, deck, navigate } = useDeckState();
  const { exit } = useApp();
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const stats = store.deckStats(deck.id, now);

  useInput((input, key) => {
    if (key.escape) exit();
  });

  const items: MenuItem<Choice>[] = [
    { value: 'review', shortcut: '1', label: 'Review', hint: stats.dueNow ? `${stats.dueNow} due` : 'nothing due' },
    { value: 'add', shortcut: '2', label: 'Add words' },
    { value: 'words', shortcut: '3', label: 'Words', hint: countWords(stats.cardCount) },
    { value: 'stats', shortcut: '4', label: 'Statistics' },
    { value: 'forecast', shortcut: '5', label: 'Review calendar', hint: `${formatDayLabel(tomorrow, now)}: ${stats.dueNextWeek[1] ?? 0}` },
    { value: 'decks', shortcut: '6', label: 'Decks', hint: `current: ${deck.name}` },
    { value: 'transfer', shortcut: '7', label: 'Export / import' },
    { value: 'quit', shortcut: 'q', label: 'Quit' },
  ];

  return (
    <Box flexDirection="column">
      <Menu items={items} onSelect={(choice) => (choice === 'quit' ? exit() : navigate(choice))} />
      <KeyHints hints={[['↑↓', 'select'], ['Enter', 'open'], ['1–7', 'shortcut'], ['q', 'quit']]} />
    </Box>
  );
}
