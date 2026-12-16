import { Box, Text } from 'ink';
import { useAppState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';

/** First run: there is no deck yet, so create one. */
export function Welcome() {
  const { switchDeck, navigate } = useAppState();

  return (
    <Box flexDirection="column">
      <Text>Welcome! Words live in decks, e.g. one deck per language.</Text>
      <Text>Create your first deck:</Text>
      <Box marginTop={1}>
        <NewDeckForm
          onCreated={(deck) => {
            switchDeck(deck);
            navigate('add');
          }}
        />
      </Box>
      <KeyHints hints={[['Enter', 'next'], ['Ctrl+C', 'quit']]} />
    </Box>
  );
}
