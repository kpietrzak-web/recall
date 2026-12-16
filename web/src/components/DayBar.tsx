import { formatDayLabel } from '../../../src/format.ts';

const MAX_BAR = 40;

interface DayBarProps {
  date: Date;
  today: Date;
  count: number;
  /** The count that gets the longest bar. */
  scale: number;
  highlight?: boolean;
}

/** One calendar day as a row: date, a bar of ■, and the word count, as in the terminal. */
export function DayBar({ date, today, count, scale, highlight = false }: DayBarProps) {
  const empty = count === 0;
  return (
    <div className={`day-bar${empty ? ' dim' : ''}${highlight ? ' bold' : ''}`}>
      <span className="day">{formatDayLabel(date, today)}</span>
      <span className="accent bar">{'■'.repeat(Math.round((count / Math.max(1, scale)) * MAX_BAR))}</span>
      <span>{count}</span>
    </div>
  );
}
