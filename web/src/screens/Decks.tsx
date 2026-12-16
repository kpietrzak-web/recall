import { countWords } from '../../../src/format.ts';
import { useAppState } from '../app-state.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';

export function Decks() {
  const { store, deck: current, chooseDeck } = useAppState();
  return (
    <section>
      <h2>Decks</h2>
      <ul className="decks">
        {store.listDecks().map((deck) => (
          <li key={deck.id} className={deck.id === current?.id ? 'current' : ''}>
            <span>
              <strong>{deck.name}</strong>{' '}
              <span className="muted">
                {countWords(deck.cardCount)} · {deck.dueCount} due · {deck.scheduler}
              </span>
            </span>
            {deck.id === current?.id ? (
              <span className="muted">in use</span>
            ) : (
              <button onClick={() => chooseDeck(store.findDeck(deck.name)!)}>Use</button>
            )}
          </li>
        ))}
      </ul>
      <h3>New deck</h3>
      <NewDeckForm />
    </section>
  );
}
