import { Box, Text } from 'ink';
import { useAppState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';

/** First run: there is no deck yet, so create one. */
export function Welcome() {
  const { switchDeck, navigate } = useAppState();

  return (
    <Box flexDirection="column">
      <Text>Witaj! Słowa trzymasz w taliach, np. jedna talia na każdy język.</Text>
      <Text>Załóż pierwszą talię:</Text>
      <Box marginTop={1}>
        <NewDeckForm
          onCreated={(deck) => {
            switchDeck(deck);
            navigate('add');
          }}
        />
      </Box>
      <KeyHints hints={[['Enter', 'dalej'], ['Ctrl+C', 'wyjście']]} />
    </Box>
  );
}
