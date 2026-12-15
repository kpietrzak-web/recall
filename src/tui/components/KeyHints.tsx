import { Box, Text } from 'ink';

/** The line of keyboard hints at the bottom of every screen. */
export function KeyHints({ hints }: { hints: Array<[key: string, action: string]> }) {
  return (
    <Box marginTop={1} gap={2}>
      {hints.map(([key, action]) => (
        <Text key={key} dimColor>
          <Text bold>{key}</Text> {action}
        </Text>
      ))}
    </Box>
  );
}
