import { useRef } from 'react';
import { countWords } from '../../../src/format.ts';
import { useDeckState } from '../app-state.tsx';
import { DayBar } from '../components/DayBar.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { useKeys } from '../use-keys.ts';

const HORIZON_DAYS = 365;

/** How many words are due on each upcoming day, scrollable a year ahead. */
export function Calendar() {
  const { store, deck, navigate } = useDeckState();
  const list = useRef<HTMLDivElement>(null);
  const now = new Date();
  const forecast = store.dueForecast(deck.id, now, HORIZON_DAYS);
  const busiestDay = Math.max(...forecast.map((day) => day.count));
  const sumOfFirst = (days: number) => forecast.slice(0, days).reduce((sum, day) => sum + day.count, 0);

  useKeys((event) => {
    const box = list.current;
    if (event.key === 'Escape') navigate('home');
    if (!box) return;
    const row = box.firstElementChild?.clientHeight ?? 24;
    const scrolls: Record<string, number> = { ArrowUp: -row, ArrowDown: row, PageUp: -box.clientHeight, PageDown: box.clientHeight };
    if (event.key in scrolls) {
      event.preventDefault();
      box.scrollBy({ top: scrolls[event.key] });
    }
  });

  return (
    <>
      <p>
        Next 7 days: <span className="bold">{countWords(sumOfFirst(7))}</span>, next 30 days:{' '}
        <span className="bold">{countWords(sumOfFirst(30))}</span>
      </p>
      <p className="dim">The first day (today) also includes overdue words. New reviews appear as you review.</p>
      <div className="calendar block" ref={list}>
        {forecast.map(({ date, count }, index) => (
          <DayBar key={date.getTime()} date={date} today={now} count={count} scale={busiestDay} highlight={index === 0} />
        ))}
      </div>
      <KeyHints hints={[['↑↓', 'scroll'], ['PgUp/PgDn', 'page'], ['Esc', 'menu', () => navigate('home')]]} />
    </>
  );
}
