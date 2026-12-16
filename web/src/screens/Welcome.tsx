import { useState } from 'react';
import { APP_NAME } from '../app-name.ts';
import { useAppState } from '../app-state.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu } from '../components/Menu.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';
import { useInstallApp } from '../install.ts';
import { pickAndImport, type Outcome } from '../transfer.ts';
import { useKeys } from '../use-keys.ts';

type Choice = 'new' | 'import' | 'install';

/** First run: there is no deck yet, so create one or bring words over. */
export function Welcome() {
  const { store, switchDeck, navigate, refresh } = useAppState();
  const installApp = useInstallApp();
  const [isCreating, setIsCreating] = useState(false);
  const [result, setResult] = useState<Outcome>();

  useKeys((event) => {
    if (event.key === 'Escape') setIsCreating(false);
  });

  async function choose(choice: Choice): Promise<void> {
    if (choice === 'new') return setIsCreating(true);
    if (choice === 'install') return installApp?.();
    const outcome = await pickAndImport(store);
    if (!outcome) return;
    setResult(outcome);
    if (!outcome.isError) {
      navigate('home');
      refresh();
    }
  }

  return (
    <>
      <p>Welcome to {APP_NAME}! Words live in decks, e.g. one deck per language.</p>
      {isCreating ? (
        <>
          <p>Create your first deck:</p>
          <div className="block">
            <NewDeckForm
              onCreated={(deck) => {
                switchDeck(deck);
                navigate('add');
              }}
            />
          </div>
          <KeyHints hints={[['Enter', 'next'], ['Esc', 'back', () => setIsCreating(false)]]} />
        </>
      ) : (
        <>
          <div className="block">
            <Menu
              items={[
                { value: 'new' as const, shortcut: '1', label: 'Create a deck', hint: 'e.g. english, then add ready-made words' },
                { value: 'import' as const, shortcut: '2', label: 'Import from file', hint: 'a file exported on another device' },
                ...(installApp
                  ? [{ value: 'install' as const, shortcut: '3', label: 'Install app', hint: 'its own window and icon, works offline' }]
                  : []),
              ]}
              onSelect={(choice) => void choose(choice)}
            />
          </div>
          {result && <p className={result.isError ? 'red' : 'green'}>{result.text}</p>}
          <KeyHints hints={[['↑↓', 'select'], ['Enter', 'choose']]} />
        </>
      )}
    </>
  );
}
