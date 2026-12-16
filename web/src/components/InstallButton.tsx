import { useEffect, useState } from 'react';

/** Chrome's install prompt event; not in the DOM typings yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * "Install app" in one click. Chrome offers it only when the app can be installed,
 * so the button shows up only then and disappears once the app is installed.
 */
export function InstallButton({ className = 'primary' }: { className?: string }) {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent>();

  useEffect(() => {
    const offer = (event: Event) => {
      event.preventDefault(); // we show our own button instead of Chrome's mini bar
      setPrompt(event as BeforeInstallPromptEvent);
    };
    const installed = () => setPrompt(undefined);
    window.addEventListener('beforeinstallprompt', offer);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('beforeinstallprompt', offer);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  if (!prompt) return null;
  return (
    <button
      className={className}
      onClick={async () => {
        await prompt.prompt();
        if ((await prompt.userChoice).outcome === 'accepted') setPrompt(undefined);
      }}
    >
      ⤓ Install app
    </button>
  );
}
