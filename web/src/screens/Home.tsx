import { useState } from 'react';
import { startOfDay } from '../../../src/day.ts';
import { countWords, formatDayLabel } from '../../../src/format.ts';
import { useDeckState, type Screen } from '../app-state.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu, type MenuItem } from '../components/Menu.tsx';
import { useInstallApp } from '../install.ts';
import { downloadExport, type Outcome } from '../transfer.ts';

type Choice = Screen | 'backup' | 'install';

export function Home() {
  const { store, deck, navigate } = useDeckState();
  const installApp = useInstallApp();
  const [result, setResult] = useState<Outcome>();
  const now = new Date();
  const tomorrow = startOfDay(now, 1);
  const stats = store.deckStats(deck.id, now);

  const items: MenuItem<Choice>[] = [
    { value: 'review', shortcut: '1', label: 'Review', hint: stats.dueNow ? `${stats.dueNow} due` : 'nothing due' },
    { value: 'add', shortcut: '2', label: 'Add words' },
    { value: 'words', shortcut: '3', label: 'Words', hint: countWords(stats.cardCount) },
    { value: 'stats', shortcut: '4', label: 'Statistics' },
    { value: 'calendar', shortcut: '5', label: 'Review calendar', hint: `${formatDayLabel(tomorrow, now)}: ${stats.dueNextWeek[1] ?? 0}` },
    { value: 'decks', shortcut: '6', label: 'Decks', hint: `current: ${deck.name}` },
    { value: 'backup', shortcut: '7', label: 'Back up words', hint: 'download all words and progress as a file' },
  ];
  if (installApp) {
    items.push({ value: 'install', shortcut: '8', label: 'Install app', hint: 'its own window and icon, works offline' });
  }

  return (
    <>
      <Menu
        items={items}
        onSelect={(choice) => {
          if (choice === 'install') void installApp?.();
          else if (choice === 'backup') setResult(downloadExport(store));
          else navigate(choice);
        }}
      />
      {result && <p className={`block ${result.isError ? 'red' : 'green'}`}>{result.text}</p>}
      <KeyHints hints={[['↑↓', 'select'], ['Enter', 'open'], [installApp ? '1–8' : '1–7', 'shortcut']]} />
    </>
  );
}
