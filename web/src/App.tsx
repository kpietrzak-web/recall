import type { ReactNode } from 'react';
import { useAppState, type Screen } from './app-state.tsx';
import { AddWords } from './screens/AddWords.tsx';
import { Calendar } from './screens/Calendar.tsx';
import { Decks } from './screens/Decks.tsx';
import { Home } from './screens/Home.tsx';
import { Review } from './screens/Review.tsx';
import { Stats } from './screens/Stats.tsx';
import { Transfer } from './screens/Transfer.tsx';
import { Welcome } from './screens/Welcome.tsx';
import { Words } from './screens/Words.tsx';

const SCREENS: Record<Screen, { title: string; Component: () => ReactNode }> = {
  home: { title: 'Menu', Component: Home },
  review: { title: 'Review', Component: Review },
  add: { title: 'Add words', Component: AddWords },
  words: { title: 'Words', Component: Words },
  stats: { title: 'Statistics', Component: Stats },
  calendar: { title: 'Review calendar', Component: Calendar },
  decks: { title: 'Decks', Component: Decks },
  transfer: { title: 'Export / import', Component: Transfer },
};

/** Like the terminal app: a framed title line, then one screen at a time. */
export function App() {
  const { deck, screen } = useAppState();
  const { title, Component } = deck ? SCREENS[screen] : { title: 'First run', Component: Welcome };

  return (
    <div className="terminal">
      <header className="title-box">
        <span>
          <span className="cyan bold">recall</span>
          <span className="dim"> · {title}</span>
        </span>
        {deck && <span className="dim">deck: {deck.name}</span>}
      </header>
      {/* key={screen} gives every visit a fresh screen, e.g. a new review session. */}
      <main className="screen" key={screen}>
        <Component />
      </main>
    </div>
  );
}
