import { useState } from 'react';
import { countWords, formatDayLabel } from '../../../src/format.ts';
import type { Card } from '../../../src/store.ts';
import { useDeckState } from '../app-state.tsx';
import { WordForm } from '../components/WordForm.tsx';

export function Words() {
  const { store, deck, refresh } = useDeckState();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<number>();
  const [error, setError] = useState<string>();

  const now = new Date();
  const cards = store.listCards(deck.id);
  const needle = query.trim().toLocaleLowerCase();
  const shown = needle
    ? cards.filter((card) => [card.word, card.translation].some((text) => text.toLocaleLowerCase().includes(needle)))
    : cards;

  function remove(card: Card) {
    if (!window.confirm(`Delete “${card.word}” and its review history?`)) return;
    store.deleteCard(card.id);
    refresh();
  }

  return (
    <section>
      <div className="toolbar">
        <h2>
          {countWords(cards.length)} in “{deck.name}”
        </h2>
        <input type="search" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {error && <p className="error">{error}</p>}
      <table className="words">
        <thead>
          <tr>
            <th>Word</th>
            <th>Translation</th>
            <th>Next review</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {shown.map((card) =>
            editing === card.id ? (
              <tr key={card.id}>
                <td colSpan={4}>
                  <WordForm
                    initial={card}
                    submitLabel="Save"
                    onCancel={() => setEditing(undefined)}
                    onSubmit={(fields) => {
                      if (fields.word !== card.word && store.hasWord(deck.id, fields.word)) {
                        setError(`“${fields.word}” is already in this deck.`);
                        return;
                      }
                      store.updateWordFields(card.id, fields);
                      setEditing(undefined);
                      setError(undefined);
                      refresh();
                    }}
                  />
                </td>
              </tr>
            ) : (
              <tr key={card.id}>
                <td>
                  <strong>{card.word}</strong>
                  {card.pronunciation && <span className="muted"> [{card.pronunciation}]</span>}
                </td>
                <td>{card.translation}</td>
                <td className="nowrap">{card.schedule.dueAt <= now ? 'due now' : formatDayLabel(card.schedule.dueAt, now)}</td>
                <td className="row-actions">
                  <button onClick={() => setEditing(card.id)}>Edit</button>
                  <button className="danger" onClick={() => remove(card)}>
                    Delete
                  </button>
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      {shown.length === 0 && <p className="muted">{cards.length === 0 ? 'No words yet.' : 'No matches.'}</p>}
    </section>
  );
}
