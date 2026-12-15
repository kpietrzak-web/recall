import { Box, Text } from 'ink';
import { useState } from 'react';
import type { SchedulerName } from '../../scheduler/index.ts';
import type { Deck } from '../../store.ts';
import { useAppState } from '../app-context.tsx';
import { Field } from './Field.tsx';
import { Menu } from './Menu.tsx';

const ALGORITHMS = [
  { value: 'fsrs' as const, label: 'FSRS', hint: 'zalecany: uczy się, kiedy zapominasz' },
  { value: 'sm2' as const, label: 'SM-2', hint: 'klasyczny, prosty i przewidywalny' },
];

/** Asks for a name, then an algorithm, and creates the deck. */
export function NewDeckForm({ onCreated }: { onCreated: (deck: Deck) => void }) {
  const { store } = useAppState();
  const [name, setName] = useState('');
  const [step, setStep] = useState<'name' | 'algorithm'>('name');
  const [error, setError] = useState<string>();

  function submitName(): void {
    const trimmed = name.trim();
    if (trimmed === '') return setError('Podaj nazwę, np. portugalski.');
    if (store.findDeck(trimmed)) return setError(`Talia „${trimmed}” już istnieje.`);
    setError(undefined);
    setStep('algorithm');
  }

  function create(algorithm: SchedulerName): void {
    onCreated(store.createDeck(name.trim(), algorithm));
  }

  return (
    <Box flexDirection="column">
      <Field
        label="Nazwa talii"
        value={name}
        onChange={setName}
        onSubmit={submitName}
        isActive={step === 'name'}
        placeholder="np. portugalski"
      />
      {error && <Text color="red">{error}</Text>}
      {step === 'algorithm' && (
        <Box flexDirection="column" marginTop={1}>
          <Text>Algorytm powtórek:</Text>
          <Menu items={ALGORITHMS} onSelect={create} />
        </Box>
      )}
    </Box>
  );
}
