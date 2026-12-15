import { Box, Text, useInput, useWindowSize } from 'ink';
import { useState } from 'react';
import { countWords, formatDayLabel } from '../../format.ts';
import { useDeckState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';

const HORIZON_DAYS = 365;
const MAX_BAR = 40;
/** Lines taken by the header, the summary and the key hints. */
const RESERVED_LINES = 12;

/** How many words are due on each upcoming day, scrollable a year ahead. */
export function Forecast() {
  const { store, deck, navigate } = useDeckState();
  const { rows } = useWindowSize();
  const [firstVisible, setFirstVisible] = useState(0);

  const now = new Date();
  const forecast = store.dueForecast(deck.id, now, HORIZON_DAYS);
  const pageSize = Math.max(7, rows - RESERVED_LINES);
  const lastStart = HORIZON_DAYS - pageSize;
  const visible = forecast.slice(firstVisible, firstVisible + pageSize);
  const busiestVisibleDay = Math.max(1, ...visible.map((day) => day.count));
  const sumOfFirst = (days: number) => forecast.slice(0, days).reduce((sum, day) => sum + day.count, 0);

  useInput((_input, key) => {
    if (key.escape) navigate('home');
    if (key.upArrow) setFirstVisible((start) => Math.max(0, start - 1));
    if (key.downArrow) setFirstVisible((start) => Math.min(lastStart, start + 1));
    if (key.pageUp) setFirstVisible((start) => Math.max(0, start - pageSize));
    if (key.pageDown) setFirstVisible((start) => Math.min(lastStart, start + pageSize));
  });

  return (
    <Box flexDirection="column">
      <Text>
        W ciągu 7 dni: <Text bold>{countWords(sumOfFirst(7))}</Text>, w ciągu 30 dni:{' '}
        <Text bold>{countWords(sumOfFirst(30))}</Text>
      </Text>
      <Text dimColor>Pierwszy dzień (dzisiejszy) obejmuje też zaległe słowa. Nowe powtórki dojdą, gdy będziesz powtarzać.</Text>

      <Box flexDirection="column" marginTop={1}>
        {visible.map(({ date, count }, index) => (
          <Box key={date.getTime()} gap={1}>
            <Box width={14}>
              <Text dimColor={count === 0} bold={firstVisible + index === 0}>
                {formatDayLabel(date, now)}
              </Text>
            </Box>
            <Text color="cyan">{'■'.repeat(Math.round((count / busiestVisibleDay) * MAX_BAR))}</Text>
            <Text dimColor={count === 0}>{count}</Text>
          </Box>
        ))}
      </Box>
      <KeyHints hints={[['↑↓', 'przewiń'], ['PgUp/PgDn', 'strona'], ['Esc', 'menu']]} />
    </Box>
  );
}
