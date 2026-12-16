import { useEffect, useState } from 'react';
import { countWords } from '../../../src/format.ts';
import { bankProgress, nextBankWords, type WordBank } from '../../../src/word-bank.ts';
import type { WordFields } from '../../../src/store.ts';
import { useDeckState } from '../app-state.tsx';
import { Field } from '../components/Field.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu } from '../components/Menu.tsx';
import { useKeys } from '../use-keys.ts';
import { WORD_BANKS } from '../word-banks.ts';

const OPTIONAL = 'optional, Enter skips';

const FIELDS: Array<{ key: keyof WordFields; label: string; required: boolean; placeholder?: string }> = [
  { key: 'word', label: 'Word', required: true },
  { key: 'pronunciation', label: 'Pronunciation', required: false, placeholder: `${OPTIONAL}, e.g. o-bri-GA-du` },
  { key: 'translation', label: 'Translation', required: true, placeholder: 'alternatives separated by ;' },
  { key: 'example', label: 'Example', required: false, placeholder: OPTIONAL },
];

const EMPTY: WordFields = { word: '', pronunciation: '', translation: '', example: '' };

/** A small form that stays open, so many words can be typed in one go. */
function ManualEntry({ onBack }: { onBack: () => void }) {
  const { store, deck, scheduler, refresh } = useDeckState();
  const [values, setValues] = useState<WordFields>(EMPTY);
  const [activeField, setActiveField] = useState(0);
  const [message, setMessage] = useState<{ text: string; isError: boolean }>();
  const [added, setAdded] = useState<WordFields[]>([]);

  useKeys((event) => {
    if (event.key === 'Escape') onBack();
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

      <KeyHints hints={[['Enter', 'next / save', submitField], ['↑', 'previous field'], ['Esc', 'back', onBack]]} />
    </>
  );
}

type Mode = 'menu' | 'manual' | 'ready-made';

/** Words come typed in by hand, or ready-made from a word bank. */
export function AddWords() {
  const { navigate } = useDeckState();
  const [mode, setMode] = useState<Mode>('menu');
  const backToChoice = () => setMode('menu');

  useKeys((event) => {
    if (mode === 'menu' && event.key === 'Escape') navigate('home');
  });

  if (mode === 'manual') return <ManualEntry onBack={backToChoice} />;
  if (mode === 'ready-made') return <ReadyMade onBack={backToChoice} />;
  return (
    <>
      <p className="dim">How do you want to add words?</p>
      <div className="block">
        <Menu<Mode>
          items={[
            { value: 'manual', shortcut: '1', label: 'Type them in', hint: 'word, pronunciation, translation, example' },
            { value: 'ready-made', shortcut: '2', label: 'Ready-made words', hint: `${WORD_BANKS[0]!.label}, most useful first` },
          ]}
          onSelect={setMode}
        />
      </div>
      <KeyHints hints={[['Enter', 'choose'], ['Esc', 'menu', () => navigate('home')]]} />
    </>
  );
}

const DEFAULT_COUNT = '50';
const PREVIEW = 8;

/** Adds the next N words of the word bank, in its order. */
function ReadyMade({ onBack }: { onBack: () => void }) {
  const { store, deck, scheduler, refresh } = useDeckState();
  const [bank, setBank] = useState<WordBank>();
  const [loadError, setLoadError] = useState<string>();
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [message, setMessage] = useState<{ text: string; isError: boolean }>();

  useEffect(() => {
    WORD_BANKS[0]!.load().then(setBank, (error: unknown) => setLoadError(String(error)));
  }, []);

  useKeys((event) => {
    if (event.key === 'Escape') onBack();
  });

  if (loadError) return <p className="red">Could not load the word list: {loadError}</p>;
  if (!bank) return <p className="dim">Loading the word list…</p>;

  const progress = bankProgress(store, deck.id, bank);
  const upNext = nextBankWords(store, deck.id, bank, PREVIEW);

  function add(): void {
    const wanted = Number(count.trim());
    if (!Number.isInteger(wanted) || wanted < 1) {
      return setMessage({ text: 'Type how many words to add, e.g. 30 or 50.', isError: true });
    }
    const words = nextBankWords(store, deck.id, bank!, wanted);
    if (words.length === 0) return setMessage({ text: 'You already have every word from this list.', isError: false });

    const now = new Date();
    store.transaction(() => {
      for (const word of words) store.addCard(deck.id, word, scheduler.newSchedule(now));
    });
    const shown = words.slice(0, 5).map((word) => word.word).join(', ');
    setMessage({
      text: `Added ${countWords(words.length)}: ${shown}${words.length > 5 ? ` and ${words.length - 5} more` : ''}. They're ready to review.`,
      isError: false,
    });
    refresh();
  }

  return (
    <>
      <p className="bold">{bank.name}</p>
      <p className="dim">{bank.description}</p>
      <p className="block">
        In this deck: <span className="bold">{progress.added}</span> of {progress.total}
      </p>
      {upNext.length > 0 ? (
        <p className="dim">
          Next up: {upNext.map((word) => word.word).join(', ')}
          {progress.total - progress.added > PREVIEW ? ', …' : ''}
        </p>
      ) : (
        <p className="green">You have the whole list. Parabéns!</p>
      )}
      <div className="block">
        <Field
          label="How many words"
          value={count}
          onChange={(value) => setCount(value.replace(/\D/g, ''))}
          onSubmit={add}
          isActive={upNext.length > 0}
          placeholder="e.g. 30 or 50"
          labelWidth={16}
        />
      </div>
      {message && <p className={`block ${message.isError ? 'red' : 'green'}`}>{message.text}</p>}
      <KeyHints hints={[['Enter', 'add', add], ['Esc', 'back', onBack]]} />
    </>
  );
}
