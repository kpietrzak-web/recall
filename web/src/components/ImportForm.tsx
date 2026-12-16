import { useState } from 'react';
import { ImportError, importCollection } from '../../../src/exchange.ts';
import { countWords } from '../../../src/format.ts';
import { useAppState } from '../app-state.tsx';

export function ImportForm() {
  const { store, refresh } = useAppState();
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();

  async function load(file: File) {
    try {
      const summary = importCollection(store, JSON.parse(await file.text()));
      setMessage({
        text:
          `Imported ${file.name}: ${summary.decksCreated} new ${summary.decksCreated === 1 ? 'deck' : 'decks'}, ` +
          `${countWords(summary.cardsAdded)} added, ${summary.cardsUpdated} updated, ${summary.cardsSkipped} unchanged.`,
      });
      refresh();
    } catch (error) {
      const reason = error instanceof ImportError ? error.message : error instanceof SyntaxError ? 'This is not a JSON file.' : String(error);
      setMessage({ text: `Nothing was imported. ${reason}`, error: true });
    }
  }

  return (
    <>
      <input
        type="file"
        accept="application/json,.json"
        aria-label="Export file to import"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          event.target.value = '';
        }}
      />
      {message && <p className={message.error ? 'error' : 'success'}>{message.text}</p>}
    </>
  );
}
