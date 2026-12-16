import { Box, Text, useInput } from 'ink';
import { useState } from 'react';
import type { WordFields } from '../../store.ts';
import { useDeckState } from '../app-context.tsx';
import { Field } from '../components/Field.tsx';
import { KeyHints } from '../components/KeyHints.tsx';

const OPTIONAL = 'optional, Enter skips';

const FIELDS: Array<{ key: keyof WordFields; label: string; required: boolean; placeholder?: string }> = [
  { key: 'word', label: 'Word', required: true },
  { key: 'pronunciation', label: 'Pronunciation', required: false, placeholder: `${OPTIONAL}, e.g. o-bri-GA-du` },
  { key: 'translation', label: 'Translation', required: true },
  { key: 'example', label: 'Example', required: false, placeholder: OPTIONAL },
];

const EMPTY: WordFields = { word: '', pronunciation: '', translation: '', example: '' };

/** A small form that stays open, so many words can be typed in one go. */
export function AddWords() {
  const { store, deck, scheduler, navigate, refresh } = useDeckState();
  const [values, setValues] = useState<WordFields>(EMPTY);
  const [activeField, setActiveField] = useState(0);
  const [message, setMessage] = useState<{ text: string; isError: boolean }>();
  const [added, setAdded] = useState<WordFields[]>([]);

  useInput((_input, key) => {
    if (key.escape) navigate('home');
    if (key.upArrow) setActiveField((index) => Math.max(0, index - 1));
  });

  function submitField(): void {
    const field = FIELDS[activeField]!;
    const value = values[field.key].trim();

    if (field.key === 'word' && store.hasWord(deck.id, value)) {
      return setMessage({ text: `"${value}" is already in the deck.`, isError: true });
    }
    if (field.required && value === '') {
      return setMessage({ text: `${field.label} is required.`, isError: true });
    }
    if (activeField < FIELDS.length - 1) {
      setMessage(undefined);
      return setActiveField(activeField + 1);
    }

    const word: WordFields = {
      word: values.word.trim(),
      pronunciation: values.pronunciation.trim(),
      translation: values.translation.trim(),
      example: values.example.trim(),
    };
    store.addCard(deck.id, word, scheduler.newSchedule(new Date()));
    setAdded((previous) => [word, ...previous]);
    setMessage({ text: `Added "${word.word}".`, isError: false });
    setValues(EMPTY);
    setActiveField(0);
    refresh();
  }

  return (
    <Box flexDirection="column">
      {FIELDS.map((field, index) => (
        <Field
          key={field.key}
          label={field.label}
          value={values[field.key]}
          placeholder={field.placeholder}
          isActive={index === activeField}
          onChange={(value) => setValues((previous) => ({ ...previous, [field.key]: value }))}
          onSubmit={submitField}
        />
      ))}

      {message && (
        <Box marginTop={1}>
          <Text color={message.isError ? 'red' : 'green'}>{message.text}</Text>
        </Box>
      )}

      {added.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text dimColor>Just added ({added.length}):</Text>
          {added.slice(0, 5).map((word) => (
            <Text key={word.word} dimColor>
              {'  '}
              {word.word} — {word.translation}
            </Text>
          ))}
        </Box>
      )}

      <KeyHints hints={[['Enter', 'next / save'], ['↑', 'previous field'], ['Esc', 'menu']]} />
    </Box>
  );
}
