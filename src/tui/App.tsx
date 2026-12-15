import { Box, Text } from 'ink';
import type { ReactNode } from 'react';
import { useAppState, type Screen } from './app-context.tsx';
import { AddWords } from './screens/AddWords.tsx';
import { Decks } from './screens/Decks.tsx';
import { Forecast } from './screens/Forecast.tsx';
import { Home } from './screens/Home.tsx';
import { Review } from './screens/Review.tsx';
import { Stats } from './screens/Stats.tsx';
import { Transfer } from './screens/Transfer.tsx';
import { Welcome } from './screens/Welcome.tsx';
import { Words } from './screens/Words.tsx';

const SCREENS: Record<Screen, { title: string; Component: () => ReactNode }> = {
  home: { title: 'Menu', Component: Home },
  review: { title: 'Powtórka', Component: Review },
  add: { title: 'Dodawanie słów', Component: AddWords },
  words: { title: 'Słowa', Component: Words },
  stats: { title: 'Statystyki', Component: Stats },
  forecast: { title: 'Kalendarz powtórek', Component: Forecast },
  decks: { title: 'Talie', Component: Decks },
  transfer: { title: 'Eksport i import', Component: Transfer },
};

export function App() {
  const { deck, screen } = useAppState();
  const { title, Component } = deck ? SCREENS[screen] : { title: 'Pierwsze uruchomienie', Component: Welcome };

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} justifyContent="space-between">
        <Text>
          <Text bold color="cyan">
            recall
          </Text>
          <Text dimColor> · {title}</Text>
        </Text>
        {deck && <Text dimColor>talia: {deck.name}</Text>}
      </Box>
      {/* key={screen} gives every visit a fresh screen, e.g. a new review session. */}
      <Box paddingX={1} paddingTop={1} flexDirection="column" key={screen}>
        <Component />
      </Box>
    </Box>
  );
}
