import { useAppState, type Screen } from './app-state.tsx';
import { InstallButton } from './components/InstallButton.tsx';
import { AddWords } from './screens/AddWords.tsx';
import { Backup } from './screens/Backup.tsx';
import { Calendar } from './screens/Calendar.tsx';
import { Decks } from './screens/Decks.tsx';
import { Review } from './screens/Review.tsx';
import { Stats } from './screens/Stats.tsx';
import { Welcome } from './screens/Welcome.tsx';
import { Words } from './screens/Words.tsx';

const SCREENS: Record<Screen, { label: string; component: () => React.JSX.Element }> = {
  review: { label: 'Review', component: Review },
  add: { label: 'Add words', component: AddWords },
  words: { label: 'Words', component: Words },
  calendar: { label: 'Calendar', component: Calendar },
  stats: { label: 'Statistics', component: Stats },
  decks: { label: 'Decks', component: Decks },
  backup: { label: 'Export / import', component: Backup },
};

export function App() {
  const { store, deck, screen, navigate, revision } = useAppState();

  if (!deck) return <Welcome />;

  const dueNow = store.deckStats(deck.id, new Date()).dueNow;
  const Current = SCREENS[screen].component;

  return (
    <div className="app">
      <header className="top-bar">
        <span className="brand">recall</span>
        <nav>
          {(Object.keys(SCREENS) as Screen[]).map((key) => (
            <button key={key} className={key === screen ? 'tab active' : 'tab'} onClick={() => navigate(key)}>
              {SCREENS[key].label}
              {key === 'review' && dueNow > 0 && <span className="badge">{dueNow}</span>}
            </button>
          ))}
        </nav>
        <InstallButton />
        <button className="deck-name" onClick={() => navigate('decks')} title="Change deck">
          {deck.name}
        </button>
      </header>
      <main key={`${screen}-${deck.id}`} data-revision={revision}>
        <Current />
      </main>
    </div>
  );
}
