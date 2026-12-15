import * as ui from '@clack/prompts';
import { Command, InvalidArgumentError, Option } from 'commander';
import { readFileSync, writeFileSync } from 'node:fs';
import { CURRENT_DECK_SETTING, defaultDatabasePath } from './config.ts';
import { exportCollection, ImportError, importCollection } from './exchange.ts';
import { countWords, formatDate, formatInterval, formatPercent } from './format.ts';
import { runReviewSession } from './review-session.ts';
import { createScheduler, GRADE_LABELS, GRADES, SCHEDULER_NAMES, type SchedulerName } from './scheduler/index.ts';
import { Store, type Deck, type WordFields } from './store.ts';
import { parseWordList } from './word-list.ts';

/** An expected problem with a message for the user; printed without a stack trace. */
class CliError extends Error {}

const program = new Command()
  .name('recall')
  .description('Nauka słówek z powtórkami rozłożonymi w czasie (skala ocen 0–5).')
  .option('--db <path>', 'plik bazy danych', defaultDatabasePath());

function openStore(): Store {
  return new Store(program.opts<{ db: string }>().db);
}

/** Opens the store, runs `work`, and always closes the store afterwards. */
async function withStore(work: (store: Store) => void | Promise<void>): Promise<void> {
  const store = openStore();
  try {
    await work(store);
  } finally {
    store.close();
  }
}

/** The deck named by `--deck`, else the current deck, else the only deck there is. */
function resolveDeck(store: Store, name?: string): Deck {
  const wanted = name ?? store.getSetting(CURRENT_DECK_SETTING);
  if (wanted) {
    const deck = store.findDeck(wanted);
    if (!deck) throw new CliError(`Nie ma talii „${wanted}”. Zobacz: recall deck list`);
    return deck;
  }

  const decks = store.listDecks();
  if (decks.length === 1) return decks[0]!;
  if (decks.length === 0) throw new CliError('Nie masz jeszcze talii. Załóż ją: recall deck create portugalski');
  throw new CliError('Masz kilka talii. Wybierz jedną: recall deck use <nazwa> albo podaj --deck <nazwa>');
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
  .option('-f, --file <path>', 'dodaj wiele słów z pliku: słowo<TAB>tłumaczenie<TAB>przykład')
  .addOption(deckOption())
  .action(
    (
      word: string | undefined,
      translation: string | undefined,
      options: { example: string; file?: string; deck?: string },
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
          if (!addWord({ word, translation, example: options.example })) throw new CliError(`„${word}” już jest w talii.`);
          console.log(`Dodano „${word}”.`);
          return;
        }

        await addInteractively(deck, addWord);
      }),
  );

async function addInteractively(deck: Deck, addWord: (fields: WordFields) => boolean): Promise<void> {
  ui.intro(`Dodawanie słów do talii „${deck.name}”. Puste słowo kończy.`);
  let added = 0;

  while (true) {
    const word = await ui.text({ message: 'Słowo' });
    if (ui.isCancel(word) || !word?.trim()) break;

    const translation = await ui.text({
      message: 'Tłumaczenie',
      validate: (value) => (value?.trim() ? undefined : 'Tłumaczenie jest wymagane.'),
    });
    if (ui.isCancel(translation)) break;

    const example = await ui.text({ message: 'Przykład (opcjonalnie)' });
    if (ui.isCancel(example)) break;

    const fields = { word: word.trim(), translation: translation.trim(), example: example?.trim() ?? '' };
    if (addWord(fields)) {
      added++;
    } else {
      ui.log.warn(`„${fields.word}” już jest w talii.`);
    }
  }

  ui.outro(`Dodano ${countWords(added)}.`);
}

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
  .command('review', { isDefault: true })
  .description('powtórka słów, które są do powtórzenia (domyślne polecenie)')
  .addOption(deckOption())
  .option('-n, --limit <count>', 'najwyżej tyle słów w tej sesji', parsePositiveInteger)
  .action((options: { deck?: string; limit?: number }) =>
    withStore(async (store) => {
      const deck = resolveDeck(store, options.deck);
      const scheduler = await createScheduler(deck.scheduler);

      ui.intro(`Powtórka: ${deck.name}`);
      const result = await runReviewSession({ store, scheduler, deck, limit: options.limit });

      if (result.reviewed === 0 && !result.stoppedEarly) {
        const [next] = store.listCards(deck.id);
        ui.outro(next ? `Nic do powtórki. Następna: ${formatDate(next.schedule.dueAt)}.` : 'Talia jest pusta. Dodaj słowa: recall add');
        return;
      }

      const grades = GRADES.filter((grade) => result.gradeCounts[grade] > 0)
        .map((grade) => `${GRADE_LABELS[grade].name}: ${result.gradeCounts[grade]}`)
        .join(', ');
      const ending = result.stoppedEarly ? 'Przerwano.' : 'Koniec na dziś!';
      ui.outro(`${ending} Powtórzono: ${result.reviewed}${grades ? ` (${grades})` : ''}.`);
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
      const days = ['dziś', 'jutro', 'za 2 dni', 'za 3 dni', 'za 4 dni', 'za 5 dni', 'za 6 dni'];

      console.log(`Talia „${deck.name}” [${deck.scheduler}]`);
      console.log(`  słów: ${stats.cardCount}, jeszcze nie powtarzanych: ${stats.neverReviewed}`);
      console.log(`  do powtórki teraz: ${stats.dueNow}, powtórzonych dziś: ${stats.reviewedToday}`);
      console.log(
        `  zapamiętane w ostatnich 30 dniach: ${stats.recentRecallRate === null ? '—' : formatPercent(stats.recentRecallRate)}`,
      );
      console.log('  powtórki w najbliższym tygodniu:');
      stats.dueNextWeek.forEach((count, day) => console.log(`    ${days[day]?.padEnd(9)} ${'■'.repeat(Math.min(count, 50))} ${count}`));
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

function parsePositiveInteger(value: string): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) throw new InvalidArgumentError('Podaj dodatnią liczbę całkowitą.');
  return number;
}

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
