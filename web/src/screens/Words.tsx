import { useEffect, useRef, useState } from 'react';
import { daysBetween } from '../../../src/day.ts';
import { countWords, formatInterval } from '../../../src/format.ts';
import type { WordFields } from '../../../src/store.ts';
import { useDeckState } from '../app-state.tsx';
import { Field } from '../components/Field.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { useKeys } from '../use-keys.ts';

const EDIT_FIELDS: Array<{ key: keyof WordFields; label: string; required: boolean }> = [
  { key: 'word', label: 'Word', required: true },
  { key: 'pronunciation', label: 'Pronunciation', required: false },
  { key: 'translation', label: 'Translation', required: true },
  { key: 'example', label: 'Example', required: false },
];

/** The deck's words, soonest review first: scroll, edit, delete. */
export function Words() {
  const { store, deck, navigate, refresh } = useDeckState();
  const [selected, setSelected] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [editing, setEditing] = useState<{ values: WordFields; field: number }>();
  const [error, setError] = useState<string>();
  const list = useRef<HTMLDivElement>(null);

  const cards = store.listCards(deck.id);
  const current = cards[selected];

  useEffect(() => {
    list.current?.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  function saveEdit(): void {
    if (!editing || !current) return;
    const field = EDIT_FIELDS[editing.field]!;
    const value = editing.values[field.key].trim();
    if (field.required && value === '') return setError(`${field.label} is required.`);
    if (field.key === 'word' && value !== current.word && store.hasWord(deck.id, value)) {
      return setError(`"${value}" is already in the deck.`);
    }
    setError(undefined);
    if (editing.field < EDIT_FIELDS.length - 1) return setEditing({ ...editing, field: editing.field + 1 });

    const { word, pronunciation, translation, example } = editing.values;
    store.updateWordFields(current.id, {
      word: word.trim(),
      pronunciation: pronunciation.trim(),
      translation: translation.trim(),
      example: example.trim(),
    });
    setEditing(undefined);
    refresh();
  }

  function remove(): void {
    if (current) {
      store.deleteCard(current.id);
      setSelected((index) => Math.max(0, Math.min(index, cards.length - 2)));
      refresh();
    }
    setConfirmingDelete(false);
  }

  const startEditing = () => current && setEditing({ values: { ...current }, field: 0 });

  useKeys((event) => {
    if (editing) {
      if (event.key === 'Escape') {
        setEditing(undefined);
        setError(undefined);
      }
      return;
    }
    if (confirmingDelete) {
      if (event.key === 'y') remove();
      else setConfirmingDelete(false);
      return;
    }
    const page = 10;
    const moves: Record<string, (index: number) => number> = {
      ArrowUp: (index) => index - 1,
      ArrowDown: (index) => index + 1,
      PageUp: (index) => index - page,
      PageDown: (index) => index + page,
      Home: () => 0,
      End: () => cards.length - 1,
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setSelected((index) => Math.max(0, Math.min(cards.length - 1, move(index))));
    }
    if (event.key === 'Escape') navigate('home');
    if ((event.key === 'x' || event.key === 'Delete') && current) setConfirmingDelete(true);
    if (event.key === 'e' && current) {
      event.preventDefault(); // don't type the "e" into the first field
      startEditing();
    }
  });

  if (cards.length === 0) {
    return (
      <>
        <p>The deck is empty. Add words from the menu.</p>
        <KeyHints hints={[['Esc', 'menu', () => navigate('home')]]} />
      </>
    );
  }

  if (editing && current) {
    return (
      <>
        <p className="dim">Editing "{current.word}" (its schedule and history stay):</p>
        <div className="block">
          {EDIT_FIELDS.map((field, index) => (
            <Field
              key={field.key}
              label={field.label}
              value={editing.values[field.key]}
              isActive={index === editing.field}
              onActivate={() => setEditing({ ...editing, field: index })}
              onChange={(value) => setEditing({ ...editing, values: { ...editing.values, [field.key]: value } })}
              onSubmit={saveEdit}
            />
          ))}
        </div>
        {error && <p className="red">{error}</p>}
        <KeyHints hints={[['Enter', 'next / save', saveEdit], ['Esc', 'cancel', () => setEditing(undefined)]]} />
      </>
    );
  }

  const now = new Date();
  return (
    <>
      <p className="dim">
        {countWords(cards.length)}, soonest review first ({selected + 1}/{cards.length})
      </p>
      <div className="word-list block" ref={list}>
        {cards.map((card, index) => {
          const isSelected = index === selected;
          const daysUntilDue = daysBetween(now, card.schedule.dueAt);
          return (
            <div
              key={card.id}
              className={`word-row${isSelected ? ' selected' : ''}`}
              onClick={() => setSelected(index)}
              onDoubleClick={startEditing}
            >
              <span className="accent">{isSelected ? '❯' : ' '}</span>
              <span className={`truncate${isSelected ? ' bold' : ''}`}>{card.word}</span>
              <span className="truncate">{card.translation}</span>
              <span className="dim">{daysUntilDue <= 0 ? 'due' : formatInterval(daysUntilDue)}</span>
            </div>
          );
        })}
      </div>

      {confirmingDelete && current ? (
        <p className="block red">
          Delete "{current.word}" and its history? (y/n){' '}
          <button type="button" className="hint" onClick={remove}>
            <b>y</b> yes
          </button>{' '}
          <button type="button" className="hint" onClick={() => setConfirmingDelete(false)}>
            <b>n</b> no
          </button>
        </p>
      ) : (
        <KeyHints
          hints={[
            ['↑↓', 'scroll'],
            ['e', 'edit', startEditing],
            ['x', 'delete', () => setConfirmingDelete(true)],
            ['Esc', 'menu', () => navigate('home')],
          ]}
        />
      )}
    </>
  );
}
