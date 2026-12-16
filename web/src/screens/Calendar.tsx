import { useState } from 'react';
import { countWords } from '../../../src/format.ts';
import { useDeckState } from '../app-state.tsx';
import { DayBars } from '../components/DayBars.tsx';

const HORIZON_DAYS = 365;
const PAGE_DAYS = 30;

/** How many words are due on each upcoming day. */
export function Calendar() {
  const { store, deck } = useDeckState();
  const [shownDays, setShownDays] = useState(PAGE_DAYS);
  const now = new Date();
  const forecast = store.dueForecast(deck.id, now, HORIZON_DAYS);
  const sumOfFirst = (days: number) => forecast.slice(0, days).reduce((sum, day) => sum + day.count, 0);

  return (
    <section>
      <h2>Review calendar</h2>
      <p>
        Next 7 days: <strong>{countWords(sumOfFirst(7))}</strong> · next 30 days: <strong>{countWords(sumOfFirst(30))}</strong>
      </p>
      <p className="muted">Today also includes overdue words. Reviews you do add their own future reviews.</p>
      <DayBars days={forecast.slice(0, shownDays)} today={now} />
      {shownDays < HORIZON_DAYS && (
        <button onClick={() => setShownDays((days) => Math.min(HORIZON_DAYS, days + PAGE_DAYS))}>Show more days</button>
      )}
    </section>
  );
}
