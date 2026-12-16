import { Box, Text } from 'ink';
import { useState } from 'react';
import type { SchedulerName } from '../../scheduler/index.ts';
import type { Deck } from '../../store.ts';
import { useAppState } from '../app-context.tsx';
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

  function create(algorithm: SchedulerName): void {
    onCreated(store.createDeck(name.trim(), algorithm));
  }

  return (
    <Box flexDirection="column">
      <Field
        label="Deck name"
        value={name}
        onChange={setName}
        onSubmit={submitName}
        isActive={step === 'name'}
        placeholder="e.g. portuguese"
      />
      {error && <Text color="red">{error}</Text>}
      {step === 'algorithm' && (
        <Box flexDirection="column" marginTop={1}>
          <Text>Review algorithm:</Text>
          <Menu items={ALGORITHMS} onSelect={create} />
        </Box>
      )}
    </Box>
  );
}
