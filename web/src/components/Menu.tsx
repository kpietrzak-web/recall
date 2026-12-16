import { useState } from 'react';
import { isTyping, useKeys } from '../use-keys.ts';

export interface MenuItem<Value> {
  value: Value;
  label: string;
  /** Shown dimmed after the label, e.g. a count. */
  hint?: string;
  /** Single key that picks this item directly. */
  shortcut?: string;
}

interface MenuProps<Value> {
  items: MenuItem<Value>[];
  onSelect: (value: Value) => void;
  isActive?: boolean;
  initialIndex?: number;
}

/** A vertical list: arrows move, Enter picks, an item's shortcut key or a click picks it directly. */
export function Menu<Value>({ items, onSelect, isActive = true, initialIndex = 0 }: MenuProps<Value>) {
  const [selected, setSelected] = useState(Math.max(0, Math.min(initialIndex, items.length - 1)));

  useKeys((event) => {
    if (isTyping(event)) return;
    if (event.key === 'ArrowUp') setSelected((index) => (index - 1 + items.length) % items.length);
    else if (event.key === 'ArrowDown') setSelected((index) => (index + 1) % items.length);
    else if (event.key === 'Enter' && items[selected]) onSelect(items[selected].value);
    else {
      const shortcut = items.find((item) => item.shortcut === event.key.toLowerCase());
      if (!shortcut) return;
      onSelect(shortcut.value);
    }
    event.preventDefault();
  }, isActive);

  const labelWidth = Math.max(...items.map((item) => item.label.length)) + 2;

  return (
    <ul className="menu" role="menu">
      {items.map((item, index) => (
        <li
          key={item.label}
          role="menuitem"
          className={index === selected ? 'selected' : ''}
          onMouseEnter={() => setSelected(index)}
          onClick={() => onSelect(item.value)}
        >
          <span className="accent pointer">{index === selected ? '❯' : ' '}</span>
          {item.shortcut !== undefined && <span className="dim">{item.shortcut}</span>}
          <span className="label" style={{ width: `${labelWidth}ch` }}>
            {item.label}
          </span>
          {item.hint && <span className="dim">{item.hint}</span>}
        </li>
      ))}
    </ul>
  );
}
