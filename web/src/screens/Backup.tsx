import { useState } from 'react';
import { exportCollection } from '../../../src/exchange.ts';
import { useAppState } from '../app-state.tsx';
import { ImportForm } from '../components/ImportForm.tsx';

/** Moving progress between devices: an export file from one, imported on the other. */
export function Backup() {
  const { store } = useAppState();
  const [exported, setExported] = useState<string>();

  function download() {
    const now = new Date();
    const name = `recall-${now.toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(exportCollection(store, now), null, 2)], { type: 'application/json' });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
    link.click();
    URL.revokeObjectURL(link.href);
    setExported(name);
  }

  return (
    <section>
      <h2>Export / import</h2>
      <p>
        Your words live only in this browser. To move progress between devices, export here and import there (and the
        other way round). Importing adds new words and, for words both sides have, keeps the more recently reviewed
        copy. The file also works as a backup.
      </p>

      <h3>Export</h3>
      <button className="primary" onClick={download}>
        Download export file
      </button>
      {exported && <p className="success">Saved {exported} to your downloads.</p>}

      <h3>Import</h3>
      <ImportForm />

      <h3>With the terminal app</h3>
      <p className="muted">
        On the Mac: <code>recall export recall.json</code> creates a file to import here, and <code>recall import file.json</code>{' '}
        loads a file exported here.
      </p>
    </section>
  );
}
