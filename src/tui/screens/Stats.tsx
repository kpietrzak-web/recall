import { Box, Text, useInput } from 'ink';
import { formatDayLabel, formatPercent } from '../../format.ts';
import { useDeckState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';

const MAX_BAR = 40;

export function Stats() {
  const { store, deck, navigate } = useDeckState();
  const now = new Date();
  const stats = store.deckStats(deck.id, now);
  const busiestDay = Math.max(1, ...stats.dueNextWeek);

  useInput((_input, key) => {
    if (key.escape || key.return) navigate('home');
  });

  return (
    <Box flexDirection="column">
      <Row label="Słowa w talii" value={stats.cardCount} />
      <Row label="Jeszcze nie powtarzane" value={stats.neverReviewed} />
      <Row label="Do powtórki teraz" value={stats.dueNow} />
      <Row label="Powtórzone dziś" value={stats.reviewedToday} />
      <Row
        label="Zapamiętane (30 dni)"
        value={stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)}
      />

      <Box flexDirection="column" marginTop={1}>
        <Text bold>Powtórki w najbliższym tygodniu</Text>
        {stats.dueNextWeek.map((count, day) => (
          <Box key={day} gap={1}>
            <Box width={14}>
              <Text dimColor>{formatDayLabel(new Date(now.getFullYear(), now.getMonth(), now.getDate() + day), now)}</Text>
            </Box>
            <Text color="cyan">{'■'.repeat(Math.round((count / busiestDay) * MAX_BAR))}</Text>
            <Text>{count}</Text>
          </Box>
        ))}
      </Box>
      <Text dimColor>Dalsze dni: Kalendarz powtórek w menu.</Text>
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
