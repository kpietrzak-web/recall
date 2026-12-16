import { useState } from 'react';
import type { Deck } from '../../../src/store.ts';
import { useAppState } from '../app-state.tsx';
import { Field } from './Field.tsx';

/** Just a name and Enter; decks always use FSRS, the recommended algorithm. */
export function NewDeckForm({ onCreated }: { onCreated: (deck: Deck) => void }) {
  const { store } = useAppState();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  function create(): void {
    const trimmed = name.trim();
    if (trimmed === '') return setError('Enter a name, e.g. Spanish.');
    if (store.findDeck(trimmed)) return setError(`Deck "${trimmed}" already exists.`);
    onCreated(store.createDeck(trimmed, 'fsrs'));
  }

  return (
    <div className="column">
      <Field label="Deck name" value={name} onChange={setName} onSubmit={create} isActive placeholder="e.g. Spanish" />
      {error && <p className="red">{error}</p>}
    </div>
  );
}
