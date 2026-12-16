#!/usr/bin/env node
import { Command, Option } from 'commander';
import { readFileSync, writeFileSync } from 'node:fs';
import { CURRENT_DECK_SETTING, defaultDatabasePath } from './config.ts';
import { currentDeck, setCurrentDeck } from './decks.ts';
import { exportCollection, ImportError, importCollection } from './exchange.ts';
import { countWords, formatDayLabel, formatInterval, formatPercent } from './format.ts';
import { createScheduler, SCHEDULER_NAMES, type SchedulerName } from './scheduler/index.ts';
import { openStore } from './node-sqlite.ts';
import type { Deck, Store, WordFields } from './store.ts';
import { startTui } from './tui/run.tsx';
import { parseWordList } from './word-list.ts';

/** An expected problem with a message for the user; printed without a stack trace. */
class CliError extends Error {}

const program = new Command()
  .name('recall')
  .description(
    'Nauka słówek z powtórkami rozłożonymi w czasie (skala ocen 0–5).\n' +
      'Uruchom bez polecenia, żeby otworzyć interaktywną aplikację.',
  )
  .option('--db <path>', 'plik bazy danych', defaultDatabasePath())
  .action(() => withStore((store) => startTui(store)));

function openDatabase(): Store {
  return openStore(program.opts<{ db: string }>().db);
}

/** Opens the store, runs `work`, and always closes the store afterwards. */
async function withStore(work: (store: Store) => void | Promise<void>): Promise<void> {
  const store = openDatabase();
  try {
    await work(store);
  } finally {
    store.close();
  }
}

/** The deck named by `--deck`, else the current one (the same deck the interactive app opens). */
function resolveDeck(store: Store, name?: string): Deck {
  const deck = name ? store.findDeck(name) : currentDeck(store);
  if (deck) return deck;
  if (name) throw new CliError(`Nie ma talii „${name}”. Zobacz: recall deck list`);
  throw new CliError('Nie masz jeszcze talii. Uruchom `recall` albo: recall deck create portugalski');
}

const deckOption = () => new Option('-d, --deck <name>', 'talia (domyślnie bieżąca)');

// ── Decks ──────────────────────────────────────────────────────────────────

const deckCommand = program.command('deck').description('zarządzanie taliami (np. jedna na język)');

deckCommand
  .command('create')
  .description('załóż nową talię')
  .argument('<name>', 'nazwa talii, np. portugalski')
  .addOption(
    new Option('-a, --algorithm <name>', 'algorytm planowania powtórek').choices(SCHEDULER_NAMES).default('fsrs'),
  )
  .action((name: string, options: { algorithm: SchedulerName }) =>
    withStore((store) => {
      if (store.findDeck(name)) throw new CliError(`Talia „${name}” już istnieje.`);
      store.createDeck(name, options.algorithm);
      if (!store.getSetting(CURRENT_DECK_SETTING)) store.setSetting(CURRENT_DECK_SETTING, name);
      console.log(`Założono talię „${name}” (algorytm: ${options.algorithm}).`);
    }),
  );

deckCommand
  .command('list')
  .description('pokaż talie')
  .action(() =>
    withStore((store) => {
      const current = store.getSetting(CURRENT_DECK_SETTING);
      const decks = store.listDecks();
      if (decks.length === 0) return console.log('Brak talii. Załóż pierwszą: recall deck create portugalski');
      for (const deck of decks) {
        const marker = deck.name === current ? '*' : ' ';
        console.log(`${marker} ${deck.name}  ${countWords(deck.cardCount)}, do powtórki: ${deck.dueCount}  [${deck.scheduler}]`);
      }
    }),
  );

deckCommand
  .command('use')
  .description('ustaw bieżącą talię')
  .argument('<name>')
  .action((name: string) =>
    withStore((store) => {
      if (!store.findDeck(name)) throw new CliError(`Nie ma talii „${name}”.`);
      store.setSetting(CURRENT_DECK_SETTING, name);
      console.log(`Bieżąca talia: ${name}`);
    }),
  );

// ── Words ──────────────────────────────────────────────────────────────────

program
  .command('add')
  .description('dodaj słowo (bez argumentów zapyta o nie po kolei)')
  .argument('[word]', 'słowo w języku obcym')
  .argument('[translation]', 'tłumaczenie')
  .option('-e, --example <text>', 'przykładowe zdanie', '')
  .option('-p, --pronunciation <text>', 'wymowa, np. o-bri-GA-du', '')
  .option('-f, --file <path>', 'dodaj wiele słów z pliku: słowo<TAB>tłumaczenie<TAB>przykład<TAB>wymowa')
  .addOption(deckOption())
  .action(
    (
      word: string | undefined,
      translation: string | undefined,
      options: { example: string; pronunciation: string; file?: string; deck?: string },
    ) =>
      withStore(async (store) => {
        const deck = resolveDeck(store, options.deck);
        const scheduler = await createScheduler(deck.scheduler);
        const addWord = (fields: WordFields): boolean => {
          if (store.hasWord(deck.id, fields.word)) return false;
          store.addCard(deck.id, fields, scheduler.newSchedule(new Date()));
          return true;
        };

        if (options.file) {
          const { words, invalidLines } = parseWordList(readFileSync(options.file, 'utf8'));
          const added = store.transaction(() => words.filter(addWord).length);
          console.log(`Dodano ${countWords(added)} do talii „${deck.name}”.`);
          if (added < words.length) console.log(`Pominięto ${words.length - added} — te słowa już są w talii.`);
          if (invalidLines.length) console.log(`Pominięto niepełne linie: ${invalidLines.join(', ')}.`);
          return;
        }

        if (word && translation) {
          if (!addWord({ word, translation, example: options.example, pronunciation: options.pronunciation })) throw new CliError(`„${word}” już jest w talii.`);
          console.log(`Dodano „${word}”.`);
          return;
        }

        await startTui(store, 'add');
      }),
  );

program
  .command('list')
  .description('pokaż słowa w talii, od najbliższej powtórki')
  .addOption(deckOption())
  .action((options: { deck?: string }) =>
    withStore((store) => {
      const deck = resolveDeck(store, options.deck);
      const now = Date.now();
      for (const card of store.listCards(deck.id)) {
        const days = (card.schedule.dueAt.getTime() - now) / 86_400_000;
        const due = days <= 0 ? 'teraz' : formatInterval(days);
        console.log(`${card.word} — ${card.translation}  (${due})`);
      }
    }),
  );

// ── Reviewing ──────────────────────────────────────────────────────────────

program
  .command('review')
  .description('otwórz od razu powtórkę')
  .addOption(deckOption())
  .action((options: { deck?: string }) =>
    withStore((store) => {
      if (options.deck) setCurrentDeck(store, resolveDeck(store, options.deck));
      return startTui(store, 'review');
    }),
  );

program
  .command('stats')
  .description('statystyki talii')
  .addOption(deckOption())
  .action((options: { deck?: string }) =>
    withStore((store) => {
      const deck = resolveDeck(store, options.deck);
      const stats = store.deckStats(deck.id, new Date());
      console.log(`Talia „${deck.name}” [${deck.scheduler}]`);
      console.log(`  słów: ${stats.cardCount}, jeszcze nie powtarzanych: ${stats.neverReviewed}`);
      console.log(`  do powtórki teraz: ${stats.dueNow}, powtórzonych dziś: ${stats.reviewedToday}`);
      console.log(
        `  zapamiętane w ostatnich 30 dniach: ${stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)}`,
      );
      console.log('Plan na kolejne dni: recall forecast');
    }),
  );

program
  .command('forecast')
  .description('ile słów będzie do powtórki w kolejnych dniach')
  .addOption(deckOption())
  .option('-n, --days <count>', 'na ile dni do przodu', '14')
  .action((options: { deck?: string; days: string }) =>
    withStore((store) => {
      const deck = resolveDeck(store, options.deck);
      const now = new Date();
      const days = Math.max(1, Number.parseInt(options.days, 10) || 14);
      for (const { date, count } of store.dueForecast(deck.id, now, days)) {
        console.log(`${formatDayLabel(date, now).padEnd(17)} ${'■'.repeat(Math.min(count, 50))} ${count}`);
      }
    }),
  );

// ── Export and import ─────────────────────────────────────────────────────

program
  .command('export')
  .description('zapisz wszystkie talie, harmonogram i historię do pliku JSON')
  .argument('<file>')
  .action((file: string) =>
    withStore((store) => {
      const data = exportCollection(store);
      writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
      const cardCount = data.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
      console.log(`Zapisano ${countWords(cardCount)} z ${data.decks.length} talii do ${file}.`);
    }),
  );

program
  .command('import')
  .description('wczytaj plik z eksportu (słowa, które już są w talii, zostaną pominięte)')
  .argument('<file>')
  .action((file: string) =>
    withStore((store) => {
      let data: unknown;
      try {
        data = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        throw new CliError(`Nie udało się odczytać ${file} jako JSON.`);
      }
      const summary = importCollection(store, data);
      console.log(
        `Nowe talie: ${summary.decksCreated}, dodano: ${countWords(summary.cardsAdded)}, pominięto: ${summary.cardsSkipped}.`,
      );
    }),
  );

try {
  await program.parseAsync();
} catch (error) {
  if (error instanceof CliError || error instanceof ImportError) {
    console.error(error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
