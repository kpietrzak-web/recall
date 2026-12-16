// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import initSqlJs from 'sql.js';
import { afterEach, describe, expect, it } from 'vitest';
import { loadSchedulers } from '../../src/scheduler/index.ts';
import { Store } from '../../src/store.ts';
import { App } from '../src/App.tsx';
import { AppProvider, ensureFirstDeck } from '../src/app-state.tsx';
import { sqlJsDatabase } from '../src/sqljs-database.ts';

// jsdom doesn't lay out pages, so it has no scrolling.
Element.prototype.scrollIntoView = () => {};

const SQL = await initSqlJs();
const schedulers = await loadSchedulers();

function startApp(words: Array<[string, string]> = []) {
  const store = new Store(sqlJsDatabase(new SQL.Database()));
  if (words.length > 0) {
    const deck = store.createDeck('portuguese', 'fsrs');
    for (const [word, translation] of words) {
      store.addCard(deck.id, { word, translation, example: '', pronunciation: '' }, schedulers.fsrs.newSchedule(new Date()));
    }
  }
  ensureFirstDeck(store);
  render(
    <AppProvider store={store} schedulers={schedulers}>
      <App />
    </AppProvider>,
  );
  return store;
}

/** A key press as the app sees it: on the focused element, bubbling up to the window. */
function press(key: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

const nextTick = () => act(() => new Promise((resolve) => setTimeout(resolve)));

afterEach(cleanup);

describe('web app', () => {
  it('opens on the menu, like the terminal app', () => {
    startApp([['olá', 'cześć']]);
    expect(screen.getByText('Bea Girl')).toBeTruthy();
    expect(screen.getByText('· Menu')).toBeTruthy();
    expect(screen.getByText('1 due')).toBeTruthy();
    expect(screen.getByText('deck: portuguese')).toBeTruthy();
  });

  it('opens a screen with its number key and goes back with Esc', () => {
    startApp([['olá', 'cześć']]);
    press('3');
    expect(screen.getByText('· Words')).toBeTruthy();
    expect(screen.getByText('olá')).toBeTruthy();
    press('Escape');
    expect(screen.getByText('· Menu')).toBeTruthy();
  });

  it('reviews a word: type, Enter reveals, Enter grades 4', async () => {
    const store = startApp([['olá', 'cześć']]);
    press('Enter'); // "Review" is selected first

    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'czesc' } });
    fireEvent.submit(screen.getByLabelText('Your answer'));
    expect(screen.getByText('✓ correct')).toBeTruthy();

    await nextTick();
    press('Enter');
    expect(screen.getByText(/Done for now! Words reviewed: 1/)).toBeTruthy();
    const deck = store.findDeck('portuguese')!;
    expect(store.listReviews(store.listCards(deck.id)[0]!.id)).toMatchObject([{ grade: 4 }]);
  });

  it('grades with a click, too', async () => {
    startApp([['sim', 'tak']]);
    press('1');
    fireEvent.submit(screen.getByLabelText('Your answer'));
    fireEvent.click(screen.getByText('Perfect', { exact: false }));
    expect(screen.getByText(/Done for now!/)).toBeTruthy();
  });

  it('adds a word field by field', () => {
    const store = startApp([['sim', 'tak']]);
    press('2');
    press('1'); // type them in
    for (const [label, value] of [
      ['Word', 'obrigado'],
      ['Pronunciation', 'o-bri-GA-du'],
      ['Translation', 'dziękuję'],
      ['Example', ''],
    ] as const) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
      press('Enter');
    }
    expect(screen.getByText('Added "obrigado".')).toBeTruthy();
    expect(store.findCard(store.findDeck('portuguese')!.id, 'obrigado')).toMatchObject({ pronunciation: 'o-bri-GA-du' });
  });

  it('deletes a word after y', () => {
    const store = startApp([['sim', 'tak']]);
    press('3');
    press('x');
    expect(screen.getByText(/Delete "sim" and its history\?/)).toBeTruthy();
    press('y');
    expect(store.listCards(store.findDeck('portuguese')!.id)).toEqual([]);
  });

  it('starts a fresh install on the menu, with a deck ready', () => {
    const store = startApp();
    expect(screen.getByText('· Menu')).toBeTruthy();
    expect(screen.getByText('deck: English')).toBeTruthy();
    expect(store.findDeck('English')).toMatchObject({ scheduler: 'fsrs' });
  });

  it('creates another deck with just a name', () => {
    const store = startApp([['sim', 'tak']]);
    press('6');
    press('n');
    fireEvent.change(screen.getByLabelText('Deck name'), { target: { value: 'Spanish' } });
    press('Enter');
    expect(store.findDeck('Spanish')).toMatchObject({ scheduler: 'fsrs' });
    expect(screen.getByText('deck: Spanish')).toBeTruthy();
  });

  it('adds ready-made words in the word bank order, continuing where it left off', async () => {
    const store = startApp([['sim', 'tak']]);
    const deck = store.findDeck('portuguese')!;
    const bank = (await import('../src/word-banks.ts')).WORD_BANKS[0]!;
    const words = (await bank.load()).words.map((word) => word.word);

    press('2');
    press('2'); // ready-made
    await screen.findByText(/In this deck/);
    for (const batch of ['2', '1']) {
      fireEvent.change(screen.getByLabelText('How many words'), { target: { value: batch } });
      press('Enter');
    }
    const added = store.listCards(deck.id).map((card) => card.word);
    expect(added.filter((word) => word !== 'sim').sort()).toEqual(words.slice(0, 3).sort());
    expect(screen.getByText(/Added 1 word:/)).toBeTruthy();
  });

  it('goes back to the main menu from the title', () => {
    startApp([['sim', 'tak']]);
    press('4');
    fireEvent.click(screen.getByTitle('Main menu'));
    expect(screen.getByText('· Menu')).toBeTruthy();
  });
});
