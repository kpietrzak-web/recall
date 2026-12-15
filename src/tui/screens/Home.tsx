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
    { value: 'review', shortcut: '1', label: 'Powtórka', hint: stats.dueNow ? `${stats.dueNow} do powtórki` : 'nic na teraz' },
    { value: 'add', shortcut: '2', label: 'Dodaj słowa' },
    { value: 'words', shortcut: '3', label: 'Przeglądaj słowa', hint: countWords(stats.cardCount) },
    { value: 'stats', shortcut: '4', label: 'Statystyki' },
    { value: 'forecast', shortcut: '5', label: 'Kalendarz powtórek', hint: `${formatDayLabel(tomorrow, now)}: ${stats.dueNextWeek[1] ?? 0}` },
    { value: 'decks', shortcut: '6', label: 'Talie', hint: `bieżąca: ${deck.name}` },
    { value: 'transfer', shortcut: '7', label: 'Eksport i import' },
    { value: 'quit', shortcut: 'q', label: 'Wyjście' },
  ];

  return (
    <Box flexDirection="column">
      <Menu items={items} onSelect={(choice) => (choice === 'quit' ? exit() : navigate(choice))} />
      <KeyHints hints={[['↑↓', 'wybór'], ['Enter', 'otwórz'], ['1–7', 'skrót'], ['q', 'wyjście']]} />
    </Box>
  );
}
