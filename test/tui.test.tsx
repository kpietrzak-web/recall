import { render } from 'ink-testing-library';
import { afterEach, describe, expect, it } from 'vitest';
import { startOfDay } from '../src/day.ts';
import { formatDayLabel } from '../src/format.ts';
import { loadSchedulers } from '../src/scheduler/index.ts';
import { openStore } from '../src/node-sqlite.ts';
import type { Store } from '../src/store.ts';
import { App } from '../src/tui/App.tsx';
import { AppProvider, type Screen } from '../src/tui/app-context.tsx';

const ENTER = '\r';
const ESCAPE = '\u001B';
const DOWN = '\u001B[B';

const schedulers = await loadSchedulers();
let cleanup: Array<() => void> = [];

afterEach(() => {
  cleanup.forEach((dispose) => dispose());
  cleanup = [];
});

function startApp(store: Store, initialScreen: Screen = 'home') {
  const app = render(
    <AppProvider store={store} schedulers={schedulers} initialScreen={initialScreen}>
      <App />
    </AppProvider>,
  );
  cleanup.push(app.unmount);
  return app;
}

/** Ink handles input asynchronously; give it a moment to re-render. */
async function press(app: ReturnType<typeof startApp>, ...keys: string[]) {
  for (const key of keys) {
    app.stdin.write(key);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

function storeWithDeck(words: Array<[string, string]> = []) {
  const store = openStore(':memory:');
  const deck = store.createDeck('portugalski', 'fsrs');
  for (const [word, translation] of words) {
    store.addCard(deck.id, { word, translation, example: '', pronunciation: '' }, schedulers.fsrs.newSchedule(new Date()));
  }
  return { store, deck };
}

describe('interactive app', () => {
  it('asks for a first deck on an empty database, then opens the add-words form', async () => {
    const store = openStore(':memory:');
    const app = startApp(store);
    expect(app.lastFrame()).toContain('Create your first deck');

    await press(app, 'portugalski', ENTER, ENTER);
    expect(store.findDeck('portugalski')?.scheduler).toBe('fsrs');
    expect(app.lastFrame()).toContain('Add words');
  });

  it('shows the menu with the number of due words', () => {
    const { store } = storeWithDeck([['olá', 'cześć']]);
    const frame = startApp(store).lastFrame();
    expect(frame).toContain('Review');
    expect(frame).toContain('1 due');
  });

  it('adds a word through the form', async () => {
    const { store, deck } = storeWithDeck();
    const app = startApp(store, 'add');

    await press(app, 'obrigado', ENTER, 'o-bri-GA-du', ENTER, 'dziękuję', ENTER, 'Muito obrigado!', ENTER);
    expect(store.listCards(deck.id)).toMatchObject([
      { word: 'obrigado', pronunciation: 'o-bri-GA-du', translation: 'dziękuję', example: 'Muito obrigado!' },
    ]);
    expect(app.lastFrame()).toContain('Added "obrigado"');
  });

  it('shows the pronunciation next to the word under review', async () => {
    const { store, deck } = storeWithDeck();
    store.addCard(
      deck.id,
      { word: 'não', translation: 'nie', example: '', pronunciation: 'NĄŁ' },
      schedulers.fsrs.newSchedule(new Date()),
    );
    expect(startApp(store, 'review').lastFrame()).toContain('[NĄŁ]');
  });

  it('runs a review: reveal, grade, summary', async () => {
    const { store, deck } = storeWithDeck([['olá', 'cześć']]);
    const app = startApp(store, 'review');
    expect(app.lastFrame()).toContain('olá');

    await press(app, 'czesc', ENTER);
    expect(app.lastFrame()).toContain('✓ correct');

    await press(app, '5');
    expect(app.lastFrame()).toContain('Done for now!');
    expect(store.listReviews(store.listCards(deck.id)[0]!.id)).toMatchObject([{ grade: 5 }]);
  });

  it('grades 4 when Enter is pressed on the answer', async () => {
    const { store, deck } = storeWithDeck([['olá', 'cześć']]);
    const app = startApp(store, 'review');

    await press(app, ENTER);
    expect(app.lastFrame()).toContain('← Enter');

    await press(app, ENTER);
    expect(app.lastFrame()).toContain('Done for now!');
    expect(store.listReviews(store.listCards(deck.id)[0]!.id)).toMatchObject([{ grade: 4 }]);
  });

  it('shows how many words are due on upcoming days', async () => {
    const { store, deck } = storeWithDeck([['olá', 'cześć']]);
    const tomorrow = startOfDay(new Date(), 1);
    store.addCard(
      deck.id,
      { word: 'amanhã', translation: 'jutro', example: '', pronunciation: '' },
      { ...schedulers.fsrs.newSchedule(new Date()), dueAt: tomorrow },
    );

    const frame = startApp(store, 'forecast').lastFrame() ?? '';
    expect(frame).toContain('Next 7 days: 2 words');
    for (const day of [startOfDay(new Date()), tomorrow]) {
      expect(frame).toMatch(new RegExp(`${formatDayLabel(day, new Date())}\\s+■+ 1`));
    }
  });

  it('opens a screen from the menu and goes back with Esc', async () => {
    const { store } = storeWithDeck();
    const app = startApp(store);

    await press(app, DOWN, DOWN, DOWN, ENTER);
    expect(app.lastFrame()).toContain('Reviews in the coming week');

    await press(app, ESCAPE);
    expect(app.lastFrame()).toContain('Add words');
  });
});
