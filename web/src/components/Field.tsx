import { useEffect, useRef } from 'react';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** Only the active field takes typing; the others show their value. */
  isActive: boolean;
  onActivate?: () => void;
  placeholder?: string;
  labelWidth?: number;
}

/** "Label › input", one line, as in the terminal app's forms. */
export function Field({ label, value, onChange, onSubmit, isActive, onActivate, placeholder, labelWidth = 15 }: FieldProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (isActive) input.current?.focus();
  }, [isActive]);

  return (
    <label className={`field${isActive ? ' active' : ''}`} onClick={onActivate}>
      <span className={isActive ? 'accent' : 'dim'} style={{ width: `${labelWidth}ch` }}>
        {label}
      </span>
      <span className={isActive ? 'accent' : 'dim'}>›</span>
      {isActive ? (
        <input
          ref={input}
          aria-label={label}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.stopPropagation();
              onSubmit();
            }
          }}
        />
      ) : (
        <span className="field-value">{value}</span>
      )}
    </label>
  );
}
