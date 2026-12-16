import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { currentDeck, setCurrentDeck } from '../../src/decks.ts';
import { FIRST_DECK } from './app-name.ts';
import type { Schedulers } from '../../src/scheduler/index.ts';
import type { Deck, Store } from '../../src/store.ts';

/** The same screens as the terminal app. */
export type Screen = 'home' | 'review' | 'add' | 'words' | 'stats' | 'calendar' | 'decks';

interface AppState {
  store: Store;
  schedulers: Schedulers;
  deck: Deck | undefined;
  screen: Screen;
  navigate: (screen: Screen) => void;
  switchDeck: (deck: Deck) => void;
  /** Re-reads everything from the store; call after a change. */
  refresh: () => void;
}

/** No first-run questions: a fresh install starts with a ready deck. */
export function ensureFirstDeck(store: Store): void {
  if (store.listDecks().length === 0) setCurrentDeck(store, store.createDeck(FIRST_DECK, 'fsrs'));
}

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ store, schedulers, children }: { store: Store; schedulers: Schedulers; children: ReactNode }) {
  const [screen, setScreen] = useState<Screen>('home');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const deck = useMemo(() => currentDeck(store), [store, revision]);

  const value = useMemo<AppState>(
    () => ({
      store,
      schedulers,
      deck,
      screen,
      navigate: setScreen,
      switchDeck: (chosen) => {
        setCurrentDeck(store, chosen);
        refresh();
      },
      refresh,
    }),
    // revision: a refresh must re-render the screens even when nothing above changed.
    [store, schedulers, deck, screen, refresh, revision],
  );

  return <AppContext value={value}>{children}</AppContext>;
}

export function useAppState(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('useAppState must be used inside <AppProvider>.');
  return state;
}

/** For screens that need a deck; App shows them only once one exists. */
export function useDeckState() {
  const state = useAppState();
  if (!state.deck) throw new Error('This screen needs a deck.');
  return { ...state, deck: state.deck, scheduler: state.schedulers[state.deck.scheduler] };
}
