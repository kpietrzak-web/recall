import { Box, Text, useInput } from 'ink';
import { useState } from 'react';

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

/** A vertical list: arrows move, Enter picks, or press an item's shortcut key. */
export function Menu<Value>({ items, onSelect, isActive = true, initialIndex = 0 }: MenuProps<Value>) {
  const [selected, setSelected] = useState(Math.min(initialIndex, items.length - 1));

  useInput(
    (input, key) => {
      if (key.upArrow) setSelected((index) => (index - 1 + items.length) % items.length);
      if (key.downArrow) setSelected((index) => (index + 1) % items.length);
      if (key.return && items[selected]) onSelect(items[selected].value);

      const shortcut = items.find((item) => item.shortcut === input.toLowerCase());
      if (shortcut) onSelect(shortcut.value);
    },
    { isActive },
  );

  const labelWidth = Math.max(...items.map((item) => item.label.length)) + 2;

  return (
    <Box flexDirection="column">
      {items.map((item, index) => {
        const isSelected = index === selected;
        return (
          <Box key={item.label} gap={1}>
            <Text color="cyan">{isSelected ? '❯' : ' '}</Text>
            {item.shortcut && <Text dimColor>{item.shortcut}</Text>}
            <Box width={labelWidth}>
              <Text color={isSelected ? 'cyan' : undefined} bold={isSelected}>
                {item.label}
              </Text>
            </Box>
            {item.hint && <Text dimColor>{item.hint}</Text>}
          </Box>
        );
      })}
    </Box>
  );
}
