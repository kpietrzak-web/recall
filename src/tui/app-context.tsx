import { createContext, useContext, useState, type ReactNode } from 'react';
import { currentDeck, setCurrentDeck } from '../decks.ts';
import type { Scheduler, Schedulers } from '../scheduler/index.ts';
import type { Deck, Store } from '../store.ts';

export type Screen = 'home' | 'review' | 'add' | 'words' | 'stats' | 'forecast' | 'decks' | 'transfer';

interface AppState {
  store: Store;
  deck: Deck | undefined;
  /** The algorithm of the current deck. */
  scheduler: Scheduler | undefined;
  screen: Screen;
  navigate: (screen: Screen) => void;
  switchDeck: (deck: Deck) => void;
  /**
   * The store is read synchronously during render, so after writing to it a
   * screen calls this to re-render with fresh numbers.
   */
  refresh: () => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

export function useAppState(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('useAppState() must be used inside <AppProvider>.');
  return state;
}

/** Like useAppState(), for screens that only make sense once a deck exists. */
export function useDeckState(): AppState & { deck: Deck; scheduler: Scheduler } {
  const state = useAppState();
  if (!state.deck || !state.scheduler) throw new Error('This screen needs a deck.');
  return state as AppState & { deck: Deck; scheduler: Scheduler };
}

interface AppProviderProps {
  store: Store;
  schedulers: Schedulers;
  initialScreen: Screen;
  children: ReactNode;
}

export function AppProvider({ store, schedulers, initialScreen, children }: AppProviderProps) {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [deck, setDeck] = useState(() => currentDeck(store));
  const [, setRevision] = useState(0);

  const state: AppState = {
    store,
    deck,
    scheduler: deck ? schedulers[deck.scheduler] : undefined,
    screen,
    navigate: setScreen,
    switchDeck: (next) => {
      setCurrentDeck(store, next);
      setDeck(next);
    },
    refresh: () => setRevision((revision) => revision + 1),
  };

  return <AppContext value={state}>{children}</AppContext>;
}
