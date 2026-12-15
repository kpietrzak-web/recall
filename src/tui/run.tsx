import { render } from 'ink';
import { loadSchedulers } from '../scheduler/index.ts';
import type { Store } from '../store.ts';
import { App } from './App.tsx';
import { AppProvider, type Screen } from './app-context.tsx';

/** Opens the full-screen interactive app and resolves when the user quits. */
export async function startTui(store: Store, initialScreen: Screen = 'home'): Promise<void> {
  const schedulers = await loadSchedulers();
  const app = render(
    <AppProvider store={store} schedulers={schedulers} initialScreen={initialScreen}>
      <App />
    </AppProvider>,
    { alternateScreen: true },
  );
  await app.waitUntilExit();
}
