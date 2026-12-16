import { useState } from 'react';
import { SCHEDULER_NAMES, type SchedulerName } from '../../../src/scheduler/index.ts';
import { useAppState } from '../app-state.tsx';

const ALGORITHMS: Record<SchedulerName, string> = {
  fsrs: 'FSRS (recommended: learns from when you forget)',
  sm2: 'SM-2 (classic SuperMemo)',
};

export function NewDeckForm() {
  const { store, chooseDeck } = useAppState();
  const [name, setName] = useState('');
  const [algorithm, setAlgorithm] = useState<SchedulerName>('fsrs');
  const [error, setError] = useState<string>();

  return (
    <form
      className="word-form"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;
        if (store.findDeck(trimmed)) {
          setError(`A deck called “${trimmed}” already exists.`);
          return;
        }
        chooseDeck(store.createDeck(trimmed, algorithm));
        setName('');
        setError(undefined);
      }}
    >
      <label>
        Deck name
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. portuguese" required />
      </label>
      <label>
        Algorithm
        <select value={algorithm} onChange={(event) => setAlgorithm(event.target.value as SchedulerName)}>
          {SCHEDULER_NAMES.map((value) => (
            <option key={value} value={value}>
              {ALGORITHMS[value]}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button type="submit" className="primary">
          Create deck
        </button>
      </div>
    </form>
  );
}
