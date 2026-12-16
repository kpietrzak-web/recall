import { formatPercent } from '../../../src/format.ts';
import { useDeckState } from '../app-state.tsx';
import { DayBars } from '../components/DayBars.tsx';

export function Stats() {
  const { store, deck } = useDeckState();
  const now = new Date();
  const stats = store.deckStats(deck.id, now);
  const rows: Array<[string, string | number]> = [
    ['Words', stats.cardCount],
    ['Due now', stats.dueNow],
    ['Never reviewed', stats.neverReviewed],
    ['Reviewed today', stats.reviewedToday],
    ['Remembered (30 days)', stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)],
  ];

  return (
    <section>
      <h2>Statistics for “{deck.name}”</h2>
      <dl className="stats">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3>Reviews in the next week</h3>
      <DayBars days={store.dueForecast(deck.id, now, 7)} today={now} />
    </section>
  );
}
