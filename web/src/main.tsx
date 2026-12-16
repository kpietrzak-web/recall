import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadSchedulers } from '../../src/scheduler/index.ts';
import { App } from './App.tsx';
import { AppProvider, ensureFirstDeck } from './app-state.tsx';
import { openBrowserStore } from './persistence.ts';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';

// Updates: a new version is fetched in the background and the app restarts on it by itself.
// It checks at start and again whenever the app comes back to the foreground.
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine) void registration?.update();
    });
  },
});

const root = createRoot(document.getElementById('root')!);

try {
  const [store, schedulers] = await Promise.all([openBrowserStore(), loadSchedulers()]);
  ensureFirstDeck(store);
  root.render(
    <StrictMode>
      <AppProvider store={store} schedulers={schedulers}>
        <App />
      </AppProvider>
    </StrictMode>,
  );
} catch (error) {
  root.render(<p className="fatal">Could not open the word database: {String(error)}</p>);
}
