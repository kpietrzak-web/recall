import { Box, Text, useWindowSize } from 'ink';
import { formatDayLabel } from '../../format.ts';

/** Fits the longest label, e.g. "niedz. 03.01.2027". */
const LABEL_WIDTH = 17;
const MAX_BAR = 40;
/** Room kept for the screen padding, the gaps and the count. */
const RESERVED_COLUMNS = LABEL_WIDTH + 12;

/** How long the longest bar may be in the current terminal. Call once per screen, not per row. */
export function useMaxBarWidth(): number {
  const { columns } = useWindowSize();
  return Math.max(0, Math.min(MAX_BAR, columns - RESERVED_COLUMNS));
}

interface DayBarProps {
  date: Date;
  today: Date;
  count: number;
  /** The count that gets the longest bar. */
  scale: number;
  maxBarWidth: number;
  highlight?: boolean;
}

/** One calendar day as a row: date, a bar, and the word count. Never wraps. */
export function DayBar({ date, today, count, scale, maxBarWidth, highlight = false }: DayBarProps) {
  const empty = count === 0;

  return (
    <Box gap={1}>
      <Box width={LABEL_WIDTH} flexShrink={0}>
        <Text dimColor={empty} bold={highlight} wrap="truncate">
          {formatDayLabel(date, today)}
        </Text>
      </Box>
      <Text color="cyan" wrap="truncate">
        {'■'.repeat(Math.round((count / Math.max(1, scale)) * maxBarWidth))}
      </Text>
      <Box flexShrink={0}>
        <Text dimColor={empty}>{count}</Text>
      </Box>
    </Box>
  );
}
