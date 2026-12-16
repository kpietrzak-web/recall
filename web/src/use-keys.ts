import { useEffect, useRef } from 'react';

/**
 * Listens to the keyboard the way Ink's useInput does in the terminal app.
 * The handler always sees the latest state; `active: false` pauses it.
 */
export function useKeys(handler: (event: KeyboardEvent) => void, active = true): void {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      latest.current(event);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
}

/** True when the key was typed into a text field, so it is text, not a shortcut. */
export function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  return target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
}
