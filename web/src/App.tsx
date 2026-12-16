import type { ReactNode } from 'react';
import { APP_NAME } from './app-name.ts';
import { useAppState, type Screen } from './app-state.tsx';
import { AddWords } from './screens/AddWords.tsx';
import { Calendar } from './screens/Calendar.tsx';
import { Decks } from './screens/Decks.tsx';
import { Home } from './screens/Home.tsx';
import { Review } from './screens/Review.tsx';
import { Stats } from './screens/Stats.tsx';
import { Words } from './screens/Words.tsx';

const SCREENS: Record<Screen, { title: string; Component: () => ReactNode }> = {
  home: { title: 'Menu', Component: Home },
  review: { title: 'Review', Component: Review },
  add: { title: 'Add words', Component: AddWords },
  words: { title: 'Words', Component: Words },
  stats: { title: 'Statistics', Component: Stats },
  calendar: { title: 'Review calendar', Component: Calendar },
  decks: { title: 'Decks', Component: Decks },
};

/** Like the terminal app: a framed title line, then one screen at a time. */
export function App() {
  const { deck, screen, navigate } = useAppState();
  const { title, Component } = SCREENS[screen];

  return (
    <div className="terminal">
      <header className="title-box">
        <span
          className="title"
          role="link"
          title="Main menu"
          onClick={() => navigate('home')}
        >
          <span className="accent bold">{APP_NAME}</span>
          <span className="dim"> · {title}</span>
        </span>
        <span className="dim">deck: {deck?.name}</span>
      </header>
      {/* key={screen} gives every visit a fresh screen, e.g. a new review session. */}
      <main className="screen" key={screen}>
        <Component />
      </main>
    </div>
  );
}
