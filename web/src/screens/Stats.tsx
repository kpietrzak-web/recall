import { startOfDay } from '../../../src/day.ts';
import { formatPercent } from '../../../src/format.ts';
import { useDeckState } from '../app-state.tsx';
import { DayBar } from '../components/DayBar.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { useKeys } from '../use-keys.ts';

export function Stats() {
  const { store, deck, navigate } = useDeckState();
  const now = new Date();
  const stats = store.deckStats(deck.id, now);
  const busiestDay = Math.max(...stats.dueNextWeek);

  useKeys((event) => {
    if (event.key === 'Escape' || event.key === 'Enter') navigate('home');
  });

  return (
    <>
      <Row label="Words in deck" value={stats.cardCount} />
      <Row label="Not reviewed yet" value={stats.neverReviewed} />
      <Row label="Due today" value={stats.dueNow} />
      <Row label="Reviewed today" value={stats.reviewedToday} />
      <Row label="Recalled (30 days)" value={stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)} />

      <div className="block">
        <p className="bold">Reviews in the coming week</p>
        {stats.dueNextWeek.map((count, day) => (
          <DayBar
            key={day}
            date={startOfDay(now, day)}
            today={now}
            count={count}
            scale={busiestDay}
          />
        ))}
      </div>
      <p className="dim">Further ahead: Review calendar in the menu.</p>
      <KeyHints hints={[['Esc', 'menu', () => navigate('home')]]} />
    </>
  );
}

function Row({ label, value }: { label: string; value: number | string }) {
  return (
    <p>
      <span className="dim stat-label">{label}</span>
      <span className="bold">{value}</span>
    </p>
  );
}
