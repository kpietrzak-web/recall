import { useEffect, useState } from 'react';

/** Chrome's install prompt event; not in the DOM typings yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Chrome fires the event once, early; keep it for whenever the menu shows up.
let pending: BeforeInstallPromptEvent | undefined;
const listeners = new Set<() => void>();
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // we offer it in the menu instead of Chrome's mini bar
  pending = event as BeforeInstallPromptEvent;
  listeners.forEach((notify) => notify());
});
window.addEventListener('appinstalled', () => {
  pending = undefined;
  listeners.forEach((notify) => notify());
});

/** A function that installs the app, or undefined when Chrome can't install it (or it already is). */
export function useInstallApp(): (() => Promise<void>) | undefined {
  const [, setVersion] = useState(0);
  useEffect(() => {
    const notify = () => setVersion((value) => value + 1);
    listeners.add(notify);
    return () => void listeners.delete(notify);
  }, []);

  const prompt = pending;
  if (!prompt) return undefined;
  return async () => {
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === 'accepted') pending = undefined;
    listeners.forEach((notify) => notify());
  };
}
