import { useState } from 'react';
import type { SchedulerName } from '../../../src/scheduler/index.ts';
import type { Deck } from '../../../src/store.ts';
import { useAppState } from '../app-state.tsx';
import { Field } from './Field.tsx';
import { Menu } from './Menu.tsx';

const ALGORITHMS = [
  { value: 'fsrs' as const, label: 'FSRS', hint: 'recommended: learns when you forget' },
  { value: 'sm2' as const, label: 'SM-2', hint: 'classic, simple and predictable' },
];

/** Asks for a name, then an algorithm, and creates the deck. */
export function NewDeckForm({ onCreated }: { onCreated: (deck: Deck) => void }) {
  const { store } = useAppState();
  const [name, setName] = useState('');
  const [step, setStep] = useState<'name' | 'algorithm'>('name');
  const [error, setError] = useState<string>();

  function submitName(): void {
    const trimmed = name.trim();
    if (trimmed === '') return setError('Enter a name, e.g. portuguese.');
    if (store.findDeck(trimmed)) return setError(`Deck "${trimmed}" already exists.`);
    setError(undefined);
    setStep('algorithm');
  }

  return (
    <div className="column">
      <Field
        label="Deck name"
        value={name}
        onChange={setName}
        onSubmit={submitName}
        isActive={step === 'name'}
        onActivate={() => setStep('name')}
        placeholder="e.g. portuguese"
      />
      {error && <p className="red">{error}</p>}
      {step === 'algorithm' && (
        <div className="block">
          <p>Review algorithm:</p>
          <Menu items={ALGORITHMS} onSelect={(algorithm: SchedulerName) => onCreated(store.createDeck(name.trim(), algorithm))} />
        </div>
      )}
    </div>
  );
}
