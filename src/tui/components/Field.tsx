import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  isActive: boolean;
  placeholder?: string;
}

/** A labelled one-line text input; only the active field takes keystrokes. */
export function Field({ label, value, onChange, onSubmit, isActive, placeholder }: FieldProps) {
  return (
    <Box gap={1}>
      <Text color={isActive ? 'cyan' : undefined} dimColor={!isActive}>
        {label.padEnd(12)}
      </Text>
      {isActive ? (
        <TextInput value={value} onChange={onChange} onSubmit={onSubmit} placeholder={placeholder} />
      ) : (
        <Text>{value}</Text>
      )}
    </Box>
  );
}
