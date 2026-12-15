import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { useState } from 'react';
import { exportCollection, importCollection } from '../../exchange.ts';
import { countWords } from '../../format.ts';
import { useDeckState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { Menu } from '../components/Menu.tsx';

type Action = 'export' | 'import';

/** Backup and restore of the whole collection as a JSON file. */
export function Transfer() {
  const { store, navigate, refresh } = useDeckState();
  const [action, setAction] = useState<Action>();
  const [path, setPath] = useState('');
  const [result, setResult] = useState<{ text: string; isError: boolean }>();

  useInput((_input, key) => {
    if (!key.escape) return;
    if (action) {
      setAction(undefined);
      setResult(undefined);
    } else {
      navigate('home');
    }
  });

  function choose(chosen: Action): void {
    setAction(chosen);
    setResult(undefined);
    setPath(chosen === 'export' ? defaultExportPath() : '');
  }

  function run(): void {
    const file = expandHome(path.trim());
    try {
      if (action === 'export') {
        const data = exportCollection(store);
        writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
        const cards = data.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
        setResult({ text: `Zapisano ${countWords(cards)} do ${file}`, isError: false });
      } else {
        const summary = importCollection(store, JSON.parse(readFileSync(file, 'utf8')));
        setResult({
          text: `Nowe talie: ${summary.decksCreated}, dodano ${countWords(summary.cardsAdded)}, pominięto: ${summary.cardsSkipped}.`,
          isError: false,
        });
        refresh();
      }
    } catch (error) {
      setResult({ text: error instanceof Error ? error.message : String(error), isError: true });
    }
  }

  if (!action) {
    return (
      <Box flexDirection="column">
        <Menu
          items={[
            { value: 'export', label: 'Eksportuj do pliku', hint: 'wszystkie talie z historią, JSON', shortcut: 'e' },
            { value: 'import', label: 'Importuj z pliku', hint: 'słowa, które już masz, zostaną pominięte', shortcut: 'i' },
          ]}
          onSelect={choose}
        />
        <KeyHints hints={[['Enter', 'wybierz'], ['Esc', 'menu']]} />
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <Text>{action === 'export' ? 'Zapisz do pliku:' : 'Wczytaj z pliku:'}</Text>
      <Box gap={1}>
        <Text color="cyan">›</Text>
        <TextInput value={path} onChange={setPath} onSubmit={run} placeholder="ścieżka do pliku .json" />
      </Box>
      {result && <Text color={result.isError ? 'red' : 'green'}>{result.text}</Text>}
      <KeyHints hints={[['Enter', action === 'export' ? 'zapisz' : 'wczytaj'], ['Esc', 'wróć']]} />
    </Box>
  );
}

function defaultExportPath(): string {
  return join('~', `recall-${new Date().toISOString().slice(0, 10)}.json`);
}

function expandHome(path: string): string {
  return resolve(path.startsWith('~') ? join(homedir(), path.slice(1)) : path);
}
