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
  review: { title: 'Review', Component: Review },
  add: { title: 'Add words', Component: AddWords },
  words: { title: 'Words', Component: Words },
  stats: { title: 'Statistics', Component: Stats },
  forecast: { title: 'Review calendar', Component: Forecast },
  decks: { title: 'Decks', Component: Decks },
  transfer: { title: 'Export / import', Component: Transfer },
};

export function App() {
  const { deck, screen } = useAppState();
  const { title, Component } = deck ? SCREENS[screen] : { title: 'First run', Component: Welcome };

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box borderStyle="round" borderColor="cyan" paddingX={1} justifyContent="space-between">
        <Text>
          <Text bold color="cyan">
            recall
          </Text>
          <Text dimColor> · {title}</Text>
        </Text>
        {deck && <Text dimColor>deck: {deck.name}</Text>}
      </Box>
      {/* key={screen} gives every visit a fresh screen, e.g. a new review session. */}
      <Box paddingX={1} paddingTop={1} flexDirection="column" key={screen}>
        <Component />
      </Box>
    </Box>
  );
}
