/** A key hint; with `onClick` it also works as a button for mouse and touch. */
export type Hint = [key: string, action: string, onClick?: () => void];

/** The line of keyboard hints at the bottom of every screen. */
export function KeyHints({ hints }: { hints: Hint[] }) {
  return (
    <div className="key-hints">
      {hints.map(([key, action, onClick]) =>
        onClick ? (
          <button key={key} type="button" className="hint" onClick={onClick}>
            <b>{key}</b> {action}
          </button>
        ) : (
          <span key={key} className="hint">
            <b>{key}</b> {action}
          </span>
        ),
      )}
    </div>
  );
}
