import { useState } from 'react';
import { useDeckState } from '../app-state.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu } from '../components/Menu.tsx';
import { downloadExport, pickAndImport, type Outcome } from '../transfer.ts';
import { useKeys } from '../use-keys.ts';

type Action = 'export' | 'import';

/** Moving progress between devices, and backups: the whole collection as a JSON file. */
export function Transfer() {
  const { store, navigate, refresh } = useDeckState();
  const [result, setResult] = useState<Outcome>();

  useKeys((event) => {
    if (event.key === 'Escape') navigate('home');
  });

  async function run(action: Action): Promise<void> {
    if (action === 'export') return setResult(downloadExport(store));
    const outcome = await pickAndImport(store);
    if (outcome) {
      setResult(outcome);
      refresh();
    }
  }

  return (
    <>
      <Menu
        items={[
          { value: 'export', label: 'Export to file', hint: 'all decks with history, JSON', shortcut: 'e' },
          { value: 'import', label: 'Import from file', hint: 'adds new words, keeps the newer progress', shortcut: 'i' },
        ]}
        onSelect={(action: Action) => void run(action)}
      />
      {result && <p className={`block ${result.isError ? 'red' : 'green'}`}>{result.text}</p>}
      <div className="block dim">
        <p>Your words live only on this device. To carry progress over, export here and import on the other one.</p>
        <p>
          The terminal app reads the same files: <span className="cyan">recall export recall.json</span> /{' '}
          <span className="cyan">recall import recall.json</span>
        </p>
      </div>
      <KeyHints hints={[['Enter', 'choose'], ['Esc', 'menu', () => navigate('home')]]} />
    </>
  );
}
