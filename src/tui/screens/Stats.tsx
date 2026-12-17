import { Box, Text, useInput } from 'ink';
import { startOfDay } from '../../day.ts';
import { formatPercent } from '../../format.ts';
import { useDeckState } from '../app-context.tsx';
import { DayBar, useMaxBarWidth } from '../components/DayBar.tsx';
import { KeyHints } from '../components/KeyHints.tsx';

export function Stats() {
  const { store, deck, navigate } = useDeckState();
  const now = new Date();
  const stats = store.deckStats(deck.id, now);
  const maxBarWidth = useMaxBarWidth();
  const busiestDay = Math.max(...stats.dueNextWeek);

  useInput((_input, key) => {
    if (key.escape || key.return) navigate('home');
  });

  return (
    <Box flexDirection="column">
      <Row label="Words in deck" value={stats.cardCount} />
      <Row label="Not reviewed yet" value={stats.neverReviewed} />
      <Row label="Due today" value={stats.dueNow} />
      <Row label="Reviewed today" value={stats.reviewedToday} />
      <Row
        label="Recalled (30 days)"
        value={stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)}
      />

      <Box flexDirection="column" marginTop={1}>
        <Text bold>Reviews in the coming week</Text>
        {stats.dueNextWeek.map((count, day) => (
          <DayBar
            key={day}
            date={startOfDay(now, day)}
            today={now}
            count={count}
            maxBarWidth={maxBarWidth}
            scale={busiestDay}
          />
        ))}
      </Box>
      <Text dimColor>Further ahead: Review calendar in the menu.</Text>
      <KeyHints hints={[['Esc', 'menu']]} />
    </Box>
  );
}

function Row({ label, value }: { label: string; value: number | string }) {
  return (
    <Box>
      <Box width={26}>
        <Text dimColor>{label}</Text>
      </Box>
      <Text bold>{value}</Text>
    </Box>
  );
}
