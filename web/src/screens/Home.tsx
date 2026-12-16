import { countWords, formatDayLabel } from '../../../src/format.ts';
import { useDeckState, type Screen } from '../app-state.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu, type MenuItem } from '../components/Menu.tsx';
import { useInstallApp } from '../install.ts';

type Choice = Screen | 'install';

export function Home() {
  const { store, deck, navigate } = useDeckState();
  const installApp = useInstallApp();
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const stats = store.deckStats(deck.id, now);

  const items: MenuItem<Choice>[] = [
    { value: 'review', shortcut: '1', label: 'Review', hint: stats.dueNow ? `${stats.dueNow} due` : 'nothing due' },
    { value: 'add', shortcut: '2', label: 'Add words' },
    { value: 'words', shortcut: '3', label: 'Words', hint: countWords(stats.cardCount) },
    { value: 'stats', shortcut: '4', label: 'Statistics' },
    { value: 'calendar', shortcut: '5', label: 'Review calendar', hint: `${formatDayLabel(tomorrow, now)}: ${stats.dueNextWeek[1] ?? 0}` },
    { value: 'decks', shortcut: '6', label: 'Decks', hint: `current: ${deck.name}` },
    { value: 'transfer', shortcut: '7', label: 'Export / import' },
  ];
  if (installApp) {
    items.push({ value: 'install', shortcut: '8', label: 'Install app', hint: 'its own window and icon, works offline' });
  }

  return (
    <>
      <Menu items={items} onSelect={(choice) => (choice === 'install' ? void installApp?.() : navigate(choice))} />
      <KeyHints hints={[['↑↓', 'select'], ['Enter', 'open'], [installApp ? '1–8' : '1–7', 'shortcut']]} />
    </>
  );
}
