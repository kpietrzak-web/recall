# recall

Vocabulary learning with spaced repetition. It is a successor to Full Recall on macOS:
the same 0–5 grade scale, the [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/ABC-of-FSRS)
algorithm instead of a neural network, and data kept locally in SQLite.

It comes in two forms that share the same algorithm, review logic and data format:

- a **terminal app** (`recall`) for macOS and other systems with Node.js,
- a **web app**, called **Bea Girl**, that installs like a desktop app on ChromeOS (and in Chrome anywhere) and
  works offline, see [Web app](#web-app). It is set up for a Brazilian learning English: it comes with a
  ready-made list of 3000 English words for Portuguese speakers.

## Requirements

- Node.js 24 or newer.

## Installation

```sh
npm install     # installs dependencies and builds the app right away
npm link        # makes the `recall` command available system-wide
```

## Usage

Type `recall` and you are in an interactive terminal app, just like Claude Code.
You don't need to know any commands:

```
 ╭────────────────────────────────────────────────────────────╮
 │ recall · Menu                         deck: portuguese     │
 ╰────────────────────────────────────────────────────────────╯

  ❯ 1 Review            12 due
    2 Add words
    3 Words             240 words
    4 Statistics
    5 Review calendar   Wed 16 Dec: 20
    6 Decks             current: portuguese
    7 Export / import
    q Quit

  ↑↓ select  Enter open  1–7 shortcut  q quit
```

Arrows and Enter select, digits are shortcuts, and Esc goes back to the menu. On first run the app
asks you to create a deck, e.g. "portuguese".

- **Review:** you see a word and can type its translation; the app checks it ignoring case
  and accents. Separate several correct translations with `;`, `,` or `/`, e.g. `hej, cześć (potocznie)`.
  Notes in parentheses are not part of the answer. Enter reveals the answer, then you grade yourself with 0–5.
  Enter on the answer screen grades 4 (Good).
- **Add words:** a form word → pronunciation → translation → example. Pronunciation and example are optional.
  Enter moves on and saves; the form stays open for the next word.
- **Words:** the list, soonest review first. The `x` key deletes a word.
- **Statistics:** word count, overdue words, recall rate over the last 30 days and the review plan for the week.
- **Review calendar:** how many words fall due on each day (with dates: Tue 15 Dec, Wed 16 Dec…),
  scrollable a year ahead, with a summary for 7 and 30 days.
- **Decks:** switch decks (e.g. one per language) and create new ones.
- **Export / import:** a backup of all decks with their history in a JSON file.

### Commands (optional, e.g. for scripts)

| Command | What it does |
|---|---|
| `recall review` / `recall add` | Opens the app straight on the review / add words screen. |
| `recall add <word> <translation> [-e example] [-p pronunciation]` | Adds a single word without opening the app. |
| `recall add -f words.tsv` | Adds many words from a file: `word<TAB>translation<TAB>example<TAB>pronunciation`, one per line. The last two columns are optional. |
| `recall deck create <name> [-a fsrs\|sm2]`, `deck list`, `deck use <name>` | Manages decks. |
| `recall list`, `recall stats` | Prints the words / statistics. |
| `recall forecast [-n 30]` | Prints how many words fall due on each upcoming day (14 days by default). |
| `recall export file.json`, `recall import file.json` | Makes a backup and restores it. |

Every command accepts `--deck <name>` to work on a deck other than the current one.

## Reviews and grades

You see a word. Type the translation or press Enter to reveal the answer. Then grade yourself with 0–5 (plain Enter gives 4):

| Grade | Meaning | What happens |
|---|---|---|
| 5 Perfect | instantly; could have waited longer | the interval grows a lot |
| 4 Good | remembered; the interval was right | the interval grows normally |
| 3 Hard | remembered with real effort | the interval grows a little |
| 2 Almost | wrong, but close | the word comes back today, in the same session |
| 1 Wrong | didn't remember, but the answer looks familiar | the word comes back today, in the same session |
| 0 Blackout | no memory at all | the word comes back today, in the same session |

The app plans in whole days: after a grade of 0–2 the word is for today again, after 3–5 for tomorrow at the
earliest. A new day starts at 4 a.m. (`src/day.ts`), so a late evening still counts as today, and all of a day's words
are due from its start.

You review in a loop of 20 words. A forgotten word stays in the loop and shows up again after the others; when a word
moves to another day, the next one waiting takes its place. (In a deck using SM-2,
a forgotten word comes back the next day.) Esc ends the review.
Grades given so far stay saved in the database.

### Pronunciation

Pronunciation is written the way a Polish speaker would read it: syllables separated by hyphens, the stressed
syllable in capitals, and nasal vowels as ą/ę, e.g. `o-bri-GA-du`, `NĄŁ` (não), `ON-tęj` (ontem).
During a review the pronunciation appears under the word in square brackets.

## Algorithms

The algorithm lives in its own module, `src/scheduler/`, behind the `Scheduler` interface. The rest of the app
only gets the next review date from it. The algorithm's state is stored in the database as JSON.

- **FSRS** (default), via the [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) library. It models
  the forgetting curve and schedules the review for the day the chance of recall drops to 90%. FSRS has four
  buttons, so the scale is mapped like this: 0–2 → Again, 3 → Hard, 4 → Good, 5 → Easy.
  Intervals grow gradually, as in Full Recall: the first grade gives at most 2 days (at most 1 day for a 4),
  and each following interval can be at most 3 times longer than the previous one. Five 5s in a row therefore give
  2, 6, 18, 54 and 162 days (`src/scheduler/gradual-growth.ts`).
- **SM-2**: the classic SuperMemo algorithm from 1987, which uses the 0–5 scale itself. Simple and predictable.

Each deck has one algorithm, fixed for good. To add a new algorithm:

1. write a `Scheduler` implementation;
2. register it in `createScheduler` (`src/scheduler/index.ts`);
3. add it to the list in `test/scheduler/contract.test.ts`. These tests check the behaviour shared by all
   algorithms: a higher grade never gives a shorter interval, and a forgotten word comes back within a day.

## Web app

The web app is a PWA: it lives in the browser, but once installed it has its own window and icon, and works
offline. It looks and works like the terminal app: the same menu (arrows, Enter or 1–7, and a click works too),
the same screens, and Esc (or a click on the title) goes back to the menu. It is kept deliberately simple: a fresh
install opens straight on the menu with an "English" deck ready, new decks need only a name (they always use
FSRS), and there is no import. On top of the terminal app, the Words screen can edit a word (`e`), and
*Add words* offers *Type them in* or *Ready-made words*.

**Ready-made words:** *Add words → Ready-made words* asks how many words to add (e.g. 30 or 50) and adds the next
ones from `src/word-banks/english-pt-br.tsv`: 3000 English words, most useful first, each with Brazilian
Portuguese translations (alternatives separated by `;`, any of them counts as correct), an example sentence with
its translation, and the pronunciation written with Brazilian Portuguese spelling. Words already in the deck are
skipped, so adding 50 twice gives the list's first 100 words.

Pronunciation key: syllables are separated by `-` and the stressed one is in capitals (`UÓ-ter`, water); `â` is
the short sound of *but* (`BÂT`); doubled vowels are long (`XIIP` sheep, `XIP` ship); `h` is breathed out like
the *r* of *rato* (`HÁUS`, house); `r` is the English r; `th` is the tongue between the teeth (`THINK`), `dh` the
same but voiced (`DHÂ`, the); final consonants have no extra vowel (`BUK`, not *buki*).

**Updates:** a new version published to GitHub Pages is picked up the next time the app starts (or comes back to
the foreground) with internet; it reloads itself onto the new version. Words and progress stay.

**Install on a Chromebook:** open https://kpietrzak-web.github.io/recall/ in Chrome and pick **Install app** in its menu.
It then appears in the launcher like any other app. (Chrome's own install icon at the right end of the address bar
does the same.)

**Data:** the web app keeps its own database inside the browser (IndexedDB) on that device. There is no server and
no account. *Back up words* in the menu downloads all decks, words and progress as a JSON file; it is in the same
format as `recall export`, so `recall import` on the Mac can load it.

**Hosting:** `.github/workflows/web.yml` builds the app on every push to `develop` and pushes the result to the
`gh-pages` branch, which GitHub Pages serves. The installed app updates itself on its next start.

**Icon:** Brazil's flag with a girl in the globe. The girl is the Twemoji emoji 1F467, © Twitter, Inc. and other
contributors, licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/)
([jdecked/twemoji](https://github.com/jdecked/twemoji)).

**Run locally:**

```sh
npm run web:dev       # development server with live reload
npm run web:build     # production build in web/dist/
npm run web:preview   # serve the production build
```

## Data

By default the database lives in `~/.recall/recall.db`. Point to another path with `--db <file>` or the `RECALL_DB`
environment variable. To back up, run `recall export backup.json` or simply copy the database file.
The web app stores its data separately, in the browser; see [Web app](#web-app).

## Development

```sh
npm run build       # compile to dist/
npm start           # build and run
npm test            # tests (vitest + ink-testing-library + testing-library/react)
npm run typecheck   # type check (tsc), terminal and web app
```

Structure:

```
src/
  cli.ts             entry point: without a command opens the app, with one works like a regular CLI
  tui/               the interactive app (Ink, i.e. React in the terminal)
    App.tsx          frame and screen switching
    app-context.tsx  shared state: database, current deck, current screen
    screens/         screens: menu, review, add words, words, statistics, calendar, decks, export/import
    components/      menu, text field, key hints, day bar, new deck form
  review-session.ts  review session logic, independent of the interface
  review-queue.ts    session queue: a loop of 20 words, forgotten ones stay in it
  store.ts           storage: decks, cards, review history, settings
  sql.ts             the small SQLite interface the store runs on
  node-sqlite.ts     opens the store on Node's built-in node:sqlite
  decks.ts           choosing the current deck
  exchange.ts        JSON export and import
  word-list.ts       importing a word list from a TSV file
  day.ts             when a day starts (4 a.m.) and counting days
  format.ts          wording: "in 3 days", "5 words", "Fri 18 Dec"
  scheduler/         algorithms: interface, grade scale, FSRS, SM-2
test/                unit tests and screen tests
web/                 the web app (Vite + React), reusing everything above except tui/, cli.ts, node-sqlite.ts
  src/screens/       the terminal app's screens, as web pages: menu, review, add words, words, ...
  src/components/    menu, key hints, field, day bar, new deck form (web twins of src/tui/components)
  src/sqljs-database.ts  the store's SQLite interface on sql.js (SQLite compiled to WebAssembly)
  src/persistence.ts saves the database file in IndexedDB after each change
  test/              the store on sql.js and the web screens (jsdom)
```
