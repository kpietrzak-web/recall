import { formatDayLabel } from '../../../src/format.ts';
import type { DayForecast } from '../../../src/store.ts';

/** One row per day: date, a bar scaled to the busiest day shown, and the count. */
export function DayBars({ days, today }: { days: DayForecast[]; today: Date }) {
  const busiest = Math.max(1, ...days.map((day) => day.count));
  return (
    <ol className="day-bars">
      {days.map(({ date, count }, index) => (
        <li key={date.getTime()} className={`${count === 0 ? 'zero' : ''}${index === 0 ? ' today' : ''}`}>
          <span className="day">{formatDayLabel(date, today)}</span>
          <span className="bar-track">
            <span className="bar" style={{ width: `${(count / busiest) * 100}%` }} />
          </span>
          <span className="count">{count}</span>
        </li>
      ))}
    </ol>
  );
}
