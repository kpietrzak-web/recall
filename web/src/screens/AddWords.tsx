import { useState } from 'react';
import { countWords } from '../../../src/format.ts';
import type { WordFields } from '../../../src/store.ts';
import { parseWordList } from '../../../src/word-list.ts';
import { useDeckState } from '../app-state.tsx';
import { WordForm } from '../components/WordForm.tsx';

const EMPTY: WordFields = { word: '', translation: '', example: '', pronunciation: '' };

export function AddWords() {
  const { store, deck, scheduler, refresh } = useDeckState();
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const [formKey, setFormKey] = useState(0);
  const [list, setList] = useState('');

  /** Adds the words that are new to the deck; returns how many were already there. */
  function addAll(words: WordFields[]): number {
    let skipped = 0;
    store.transaction(() => {
      for (const fields of words) {
        if (store.hasWord(deck.id, fields.word)) skipped++;
        else store.addCard(deck.id, fields, scheduler.newSchedule(new Date()));
      }
    });
    refresh();
    return skipped;
  }

  function addOne(fields: WordFields) {
    if (addAll([fields]) > 0) {
      setMessage({ text: `“${fields.word}” is already in this deck.`, error: true });
      return;
    }
    setMessage({ text: `Added “${fields.word}”. It's ready to review.` });
    setFormKey((key) => key + 1); // fresh, empty form
  }

  function addList() {
    const { words, invalidLines } = parseWordList(list);
    if (invalidLines.length > 0) {
      setMessage({ text: `Lines without a word and a translation: ${invalidLines.join(', ')}. Nothing was added.`, error: true });
      return;
    }
    const skipped = addAll(words);
    setMessage({
      text: `Added ${countWords(words.length - skipped)}.${skipped > 0 ? ` Skipped ${countWords(skipped)} already in the deck.` : ''}`,
    });
    setList('');
  }

  return (
    <section>
      <h2>Add words to “{deck.name}”</h2>
      <WordForm key={formKey} initial={EMPTY} submitLabel="Add word" onSubmit={addOne} />
      {message && <p className={message.error ? 'error' : 'success'}>{message.text}</p>}

      <details className="bulk">
        <summary>Paste a list</summary>
        <p className="muted">
          One word per line, columns separated by tabs (as copied from a spreadsheet): word, translation, example,
          pronunciation. Only the first two are required. Lines starting with # are ignored.
        </p>
        <textarea rows={8} value={list} onChange={(event) => setList(event.target.value)} aria-label="Word list" />
        <button onClick={addList} disabled={list.trim() === ''}>
          Add the list
        </button>
      </details>
    </section>
  );
}
