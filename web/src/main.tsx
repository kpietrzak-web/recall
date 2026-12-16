import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadSchedulers } from '../../src/scheduler/index.ts';
import { App } from './App.tsx';
import { AppProvider } from './app-state.tsx';
import { openBrowserStore } from './persistence.ts';
import './styles.css';

const root = createRoot(document.getElementById('root')!);

try {
  const [store, schedulers] = await Promise.all([openBrowserStore(), loadSchedulers()]);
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
