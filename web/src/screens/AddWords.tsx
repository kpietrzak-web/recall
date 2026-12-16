import { useState } from 'react';
import type { WordFields } from '../../../src/store.ts';
import { useDeckState } from '../app-state.tsx';
import { Field } from '../components/Field.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { useKeys } from '../use-keys.ts';

const OPTIONAL = 'optional, Enter skips';

const FIELDS: Array<{ key: keyof WordFields; label: string; required: boolean; placeholder?: string }> = [
  { key: 'word', label: 'Word', required: true },
  { key: 'pronunciation', label: 'Pronunciation', required: false, placeholder: `${OPTIONAL}, e.g. o-bri-GA-du` },
  { key: 'translation', label: 'Translation', required: true, placeholder: 'alternatives separated by ;' },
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

  useKeys((event) => {
    if (event.key === 'Escape') navigate('home');
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveField((index) => Math.max(0, index - 1));
    }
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
    <>
      {FIELDS.map((field, index) => (
        <Field
          key={field.key}
          label={field.label}
          value={values[field.key]}
          placeholder={field.placeholder}
          isActive={index === activeField}
          onActivate={() => setActiveField(index)}
          onChange={(value) => setValues((previous) => ({ ...previous, [field.key]: value }))}
          onSubmit={submitField}
        />
      ))}

      {message && <p className={`block ${message.isError ? 'red' : 'green'}`}>{message.text}</p>}

      {added.length > 0 && (
        <div className="block dim">
          <p>Just added ({added.length}):</p>
          {added.slice(0, 5).map((word) => (
            <p key={word.word}>
              {'  '}
              {word.word} — {word.translation}
            </p>
          ))}
        </div>
      )}

      <KeyHints hints={[['Enter', 'next / save', submitField], ['↑', 'previous field'], ['Esc', 'menu', () => navigate('home')]]} />
    </>
  );
}
