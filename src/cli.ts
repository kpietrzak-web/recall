#!/usr/bin/env node
import { Command, Option } from 'commander';
import { readFileSync, writeFileSync } from 'node:fs';
import { CURRENT_DECK_SETTING, defaultDatabasePath } from './config.ts';
import { currentDeck, setCurrentDeck } from './decks.ts';
import { exportCollection, ImportError, importCollection } from './exchange.ts';
import { countWords, formatDayLabel, formatInterval, formatPercent, pluralize } from './format.ts';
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
    'Learn vocabulary with spaced repetition (grade scale 0–5).\n' +
      'Run without a command to open the interactive app.',
  )
  .option('--db <path>', 'database file', defaultDatabasePath())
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
  if (name) throw new CliError(`There is no deck "${name}". See: recall deck list`);
  throw new CliError('You have no decks yet. Run `recall` or: recall deck create portuguese');
}

const deckOption = () => new Option('-d, --deck <name>', 'deck (defaults to the current one)');

// ── Decks ──────────────────────────────────────────────────────────────────

const deckCommand = program.command('deck').description('manage decks (e.g. one per language)');

deckCommand
  .command('create')
  .description('create a new deck')
  .argument('<name>', 'deck name, e.g. portuguese')
  .addOption(
    new Option('-a, --algorithm <name>', 'review scheduling algorithm').choices(SCHEDULER_NAMES).default('fsrs'),
  )
  .action((name: string, options: { algorithm: SchedulerName }) =>
    withStore((store) => {
      if (store.findDeck(name)) throw new CliError(`Deck "${name}" already exists.`);
      store.createDeck(name, options.algorithm);
      if (!store.getSetting(CURRENT_DECK_SETTING)) store.setSetting(CURRENT_DECK_SETTING, name);
      console.log(`Created deck "${name}" (algorithm: ${options.algorithm}).`);
    }),
  );

deckCommand
  .command('list')
  .description('list decks')
  .action(() =>
    withStore((store) => {
      const current = store.getSetting(CURRENT_DECK_SETTING);
      const decks = store.listDecks();
      if (decks.length === 0) return console.log('No decks. Create the first one: recall deck create portuguese');
      for (const deck of decks) {
        const marker = deck.name === current ? '*' : ' ';
        console.log(`${marker} ${deck.name}  ${countWords(deck.cardCount)}, due: ${deck.dueCount}  [${deck.scheduler}]`);
      }
    }),
  );

deckCommand
  .command('use')
  .description('set the current deck')
  .argument('<name>')
  .action((name: string) =>
    withStore((store) => {
      if (!store.findDeck(name)) throw new CliError(`There is no deck "${name}".`);
      store.setSetting(CURRENT_DECK_SETTING, name);
      console.log(`Current deck: ${name}`);
    }),
  );

// ── Words ──────────────────────────────────────────────────────────────────

program
  .command('add')
  .description('add a word (without arguments, asks for each field in turn)')
  .argument('[word]', 'the word in the foreign language')
  .argument('[translation]', 'translation')
  .option('-e, --example <text>', 'example sentence', '')
  .option('-p, --pronunciation <text>', 'pronunciation, e.g. o-bri-GA-du', '')
  .option('-f, --file <path>', 'add many words from a file: word<TAB>translation<TAB>example<TAB>pronunciation')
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
          console.log(`Added ${countWords(added)} to deck "${deck.name}".`);
          if (added < words.length) console.log(`Skipped ${words.length - added} — already in the deck.`);
          if (invalidLines.length) console.log(`Skipped incomplete lines: ${invalidLines.join(', ')}.`);
          return;
        }

        if (word && translation) {
          if (!addWord({ word, translation, example: options.example, pronunciation: options.pronunciation })) throw new CliError(`"${word}" is already in the deck.`);
          console.log(`Added "${word}".`);
          return;
        }

        await startTui(store, 'add');
      }),
  );

program
  .command('list')
  .description('list the words in a deck, soonest review first')
  .addOption(deckOption())
  .action((options: { deck?: string }) =>
    withStore((store) => {
      const deck = resolveDeck(store, options.deck);
      const now = Date.now();
      for (const card of store.listCards(deck.id)) {
        const days = (card.schedule.dueAt.getTime() - now) / 86_400_000;
        const due = days <= 0 ? 'now' : formatInterval(days);
        console.log(`${card.word} — ${card.translation}  (${due})`);
      }
    }),
  );

// ── Reviewing ──────────────────────────────────────────────────────────────

program
  .command('review')
  .description('start a review right away')
  .addOption(deckOption())
  .action((options: { deck?: string }) =>
    withStore((store) => {
      if (options.deck) setCurrentDeck(store, resolveDeck(store, options.deck));
      return startTui(store, 'review');
    }),
  );

program
  .command('stats')
  .description('deck statistics')
  .addOption(deckOption())
  .action((options: { deck?: string }) =>
    withStore((store) => {
      const deck = resolveDeck(store, options.deck);
      const stats = store.deckStats(deck.id, new Date());
      console.log(`Deck "${deck.name}" [${deck.scheduler}]`);
      console.log(`  words: ${stats.cardCount}, not reviewed yet: ${stats.neverReviewed}`);
      console.log(`  due now: ${stats.dueNow}, reviewed today: ${stats.reviewedToday}`);
      console.log(
        `  recalled in the last 30 days: ${stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)}`,
      );
      console.log('Upcoming days: recall forecast');
    }),
  );

program
  .command('forecast')
  .description('how many words fall due on upcoming days')
  .addOption(deckOption())
  .option('-n, --days <count>', 'how many days ahead', '14')
  .action((options: { deck?: string; days: string }) =>
    withStore((store) => {
      const deck = resolveDeck(store, options.deck);
      const now = new Date();
      const days = Math.max(1, Number.parseInt(options.days, 10) || 14);
      for (const { date, count } of store.dueForecast(deck.id, now, days)) {
        console.log(`${formatDayLabel(date, now).padEnd(16)} ${'■'.repeat(Math.min(count, 50))} ${count}`);
      }
    }),
  );

// ── Export and import ─────────────────────────────────────────────────────

program
  .command('export')
  .description('save all decks, schedules and history to a JSON file')
  .argument('<file>')
  .action((file: string) =>
    withStore((store) => {
      const data = exportCollection(store);
      writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
      const cardCount = data.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
      console.log(`Saved ${countWords(cardCount)} from ${data.decks.length} ${pluralize(data.decks.length, 'deck', 'decks')} to ${file}.`);
    }),
  );

program
  .command('import')
  .description('load an export file (new words are added; for words you already have, the more recently reviewed version wins)')
  .argument('<file>')
  .action((file: string) =>
    withStore((store) => {
      let data: unknown;
      try {
        data = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        throw new CliError(`Could not read ${file} as JSON.`);
      }
      const summary = importCollection(store, data);
      console.log(
        `New decks: ${summary.decksCreated}, added: ${countWords(summary.cardsAdded)}, updated: ${summary.cardsUpdated}, unchanged: ${summary.cardsSkipped}.`,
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
