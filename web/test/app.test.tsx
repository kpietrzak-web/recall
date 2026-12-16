// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import initSqlJs from 'sql.js';
import { afterEach, describe, expect, it } from 'vitest';
import { loadSchedulers } from '../../src/scheduler/index.ts';
import { Store } from '../../src/store.ts';
import { App } from '../src/App.tsx';
import { AppProvider } from '../src/app-state.tsx';
import { sqlJsDatabase } from '../src/sqljs-database.ts';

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
  render(
    <AppProvider store={store} schedulers={schedulers}>
      <App />
    </AppProvider>,
  );
  return store;
}

const nextTick = () => new Promise((resolve) => setTimeout(resolve));

afterEach(cleanup);

describe('web app', () => {
  it('starts with a choice between importing and a new deck', () => {
    const store = startApp();
    expect(screen.getByText('Bring your words')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Deck name'), { target: { value: 'portuguese' } });
    fireEvent.click(screen.getByText('Create deck'));
    expect(store.findDeck('portuguese')).toBeDefined();
    expect(screen.getByText('Nothing to review right now')).toBeTruthy();
  });

  it('reviews a word: type, reveal, grade with Enter', async () => {
    const store = startApp([['olá', 'cześć']]);
    expect(screen.getByText('olá')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'czesc' } });
    fireEvent.click(screen.getByText('Show answer'));
    expect(screen.getByText('✓ correct')).toBeTruthy();

    await nextTick(); // the grade keys listen from the next tick on
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByText(/Done for now! Words reviewed: 1/)).toBeTruthy();
    const deck = store.findDeck('portuguese')!;
    expect(store.listReviews(store.listCards(deck.id)[0]!.id)).toMatchObject([{ grade: 4 }]);
  });

  it('grades with a click on a grade button', () => {
    startApp([['sim', 'tak']]);
    fireEvent.click(screen.getByText('Show answer'));
    fireEvent.click(screen.getByText('Perfect'));
    expect(screen.getByText(/Done for now!/)).toBeTruthy();
  });

  it('adds a word and shows it in the word list', () => {
    startApp([['sim', 'tak']]);
    fireEvent.click(screen.getByRole('button', { name: 'Add words' }));
    fireEvent.change(screen.getByLabelText('Word'), { target: { value: 'obrigado' } });
    fireEvent.change(screen.getByLabelText('Translation'), { target: { value: 'dziękuję' } });
    fireEvent.click(screen.getByText('Add word'));
    expect(screen.getByText(/Added “obrigado”/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Words' }));
    expect(screen.getByText('obrigado')).toBeTruthy();
    expect(screen.getByText('2 words in “portuguese”')).toBeTruthy();
  });
});
