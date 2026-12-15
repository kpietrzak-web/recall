import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { useState } from 'react';
import { formatDate, formatInterval } from '../../format.ts';
import { isSameAnswer, ReviewSession } from '../../review-session.ts';
import { type Grade, GRADE_LABELS, GRADES, isGrade } from '../../scheduler/index.ts';
import { useDeckState } from '../app-context.tsx';
import { KeyHints } from '../components/KeyHints.tsx';

type Phase = 'question' | 'answer';

/** The grade Enter gives on the answer screen: the usual "I knew it". */
const ENTER_GRADE: Grade = 4;

export function Review() {
  const { store, deck, scheduler, navigate, refresh } = useDeckState();
  const [session] = useState(() => new ReviewSession(store, scheduler, deck));
  const [phase, setPhase] = useState<Phase>('question');
  const [typed, setTyped] = useState('');
  const [lastOutcome, setLastOutcome] = useState<string>();

  const card = session.current;

  useInput((input, key) => {
    if (key.escape) {
      refresh();
      navigate('home');
      return;
    }
    if (!card) {
      if (key.return) navigate('home');
      return;
    }
    if (phase !== 'answer') return;

    const grade = key.return ? ENTER_GRADE : Number(input);
    if ((key.return || input !== '') && isGrade(grade)) {
      const { schedule, comesBack } = session.grade(grade);
      setLastOutcome(
        `„${card.word}”: ${comesBack ? 'wróci jeszcze w tej sesji' : `następna powtórka ${formatInterval(schedule.intervalDays)}`}`,
      );
      setTyped('');
      setPhase('question');
      refresh();
    }
  });

  if (!card) {
    return <SessionSummary session={session} nextDueAt={store.nextDueAt(deck.id)} />;
  }

  return (
    <Box flexDirection="column">
      {lastOutcome && <Text dimColor>→ {lastOutcome}</Text>}
      <Box marginY={1} flexDirection="column">
        <Text dimColor>
          Słowo {session.reviewed + 1} · zostało jeszcze {session.remaining}
        </Text>
        <Text bold color="yellow">
          {card.word}
        </Text>
        {card.pronunciation && <Text dimColor>[{card.pronunciation}]</Text>}
      </Box>

      {phase === 'question' ? (
        <>
          <Box gap={1}>
            <Text color="cyan">›</Text>
            <TextInput
              value={typed}
              onChange={setTyped}
              onSubmit={() => setPhase('answer')}
              placeholder="wpisz tłumaczenie albo od razu naciśnij Enter"
            />
          </Box>
          <KeyHints hints={[['Enter', 'pokaż odpowiedź'], ['Esc', 'zakończ']]} />
        </>
      ) : (
        <>
          <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1}>
            <Text bold>{card.translation}</Text>
            {card.example && <Text italic>{card.example}</Text>}
            {typed.trim() !== '' &&
              (isSameAnswer(typed, card.translation) ? (
                <Text color="green">✓ zgadza się</Text>
              ) : (
                <Text color="red">Twoja odpowiedź: {typed}</Text>
              ))}
          </Box>
          <Box flexDirection="column" marginTop={1}>
            <Text>Jak dobrze pamiętałeś?</Text>
            {[...GRADES].reverse().map((grade) => (
              <Text key={grade}>
                <Text bold color={grade >= 3 ? 'green' : 'red'}>
                  {grade}
                </Text>{' '}
                {GRADE_LABELS[grade].name} <Text dimColor>— {GRADE_LABELS[grade].hint}</Text>
                {grade === ENTER_GRADE && <Text color="cyan"> ← Enter</Text>}
              </Text>
            ))}
          </Box>
          <KeyHints hints={[['0–5', 'oceń'], ['Enter', `ocena ${ENTER_GRADE}`], ['Esc', 'zakończ']]} />
        </>
      )}
    </Box>
  );
}

function SessionSummary({ session, nextDueAt }: { session: ReviewSession; nextDueAt: Date | undefined }) {
  const grades = GRADES.filter((grade) => session.gradeCounts[grade] > 0);

  return (
    <Box flexDirection="column">
      {session.reviewed === 0 ? (
        <Text>Nic do powtórki. {nextDueAt ? `Następna powtórka: ${formatDate(nextDueAt)}.` : 'Dodaj pierwsze słowa.'}</Text>
      ) : (
        <>
          <Text color="green" bold>
            Koniec na teraz! Powtórzone słowa: {session.reviewed}
          </Text>
          {grades.map((grade) => (
            <Text key={grade} dimColor>
              {GRADE_LABELS[grade].name}: {session.gradeCounts[grade]}
            </Text>
          ))}
          {nextDueAt && <Text>Następna powtórka: {formatDate(nextDueAt)}.</Text>}
        </>
      )}
      <KeyHints hints={[['Enter', 'menu']]} />
    </Box>
  );
}
