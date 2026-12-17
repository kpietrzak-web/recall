import { useEffect, useState } from 'react';
import { formatDate, formatInterval } from '../../../src/format.ts';
import { isSameAnswer, ReviewSession } from '../../../src/review-session.ts';
import { type Grade, GRADE_LABELS, GRADES, isGrade } from '../../../src/scheduler/index.ts';
import { useDeckState } from '../app-state.tsx';
import { KeyHints } from '../components/KeyHints.tsx';
import { useKeys } from '../use-keys.ts';

type Phase = 'question' | 'answer';

/** The grade Enter gives on the answer screen: the usual "I knew it". */
const ENTER_GRADE: Grade = 4;

export function Review() {
  const { store, deck, scheduler, navigate, refresh } = useDeckState();
  const [session] = useState(() => new ReviewSession(store, scheduler, deck));
  const [phase, setPhase] = useState<Phase>('question');
  const [typed, setTyped] = useState('');
  const [lastOutcome, setLastOutcome] = useState<string>();
  const [finishedBatch, setFinishedBatch] = useState<number>();
  // The Enter that reveals the answer must not also grade it.
  const [gradeKeysReady, setGradeKeysReady] = useState(false);
  const card = session.current;

  useEffect(() => {
    if (phase !== 'answer') return setGradeKeysReady(false);
    const timer = setTimeout(() => setGradeKeysReady(true));
    return () => clearTimeout(timer);
  }, [phase]);

  function finish() {
    refresh();
    navigate('home');
  }

  function grade(value: Grade) {
    if (!card) return;
    const { schedule, comesBack, finishedBatch } = session.grade(value);
    setLastOutcome(`"${card.word}": ${comesBack ? 'comes back later in this batch' : `next review ${formatInterval(schedule.intervalDays)}`}`);
    setFinishedBatch(finishedBatch);
    setTyped('');
    setPhase('question');
    refresh();
  }

  useKeys((event) => {
    if (event.key === 'Escape') return finish();
    if (!card) {
      if (event.key === 'Enter') navigate('home');
      return;
    }
    if (phase !== 'answer' || !gradeKeysReady) return;
    const value = event.key === 'Enter' ? ENTER_GRADE : Number(event.key);
    if ((event.key === 'Enter' || /^\d$/.test(event.key)) && isGrade(value)) {
      event.preventDefault();
      grade(value);
    }
  });

  if (!card) return <SessionSummary session={session} nextDueAt={store.nextDueAt(deck.id)} onMenu={() => navigate('home')} />;

  return (
    <>
      {lastOutcome && <p className="dim">→ {lastOutcome}</p>}
      {finishedBatch && (
        <p className="green">
          ✓ Batch {finishedBatch} of {session.batchCount} done. A good moment for a break.
        </p>
      )}
      <div className="block">
        <p className="dim">
          Word {session.reviewed + 1} · {session.remaining} left after this one
          {session.batchCount > 1 && ` · batch ${session.batchNumber} of ${session.batchCount}`}
        </p>
        <p className="highlight bold word">{card.word}</p>
        {card.pronunciation && <p className="dim">[{card.pronunciation}]</p>}
      </div>

      {phase === 'question' ? (
        <>
          <form
            className="prompt"
            onSubmit={(event) => {
              event.preventDefault();
              setPhase('answer');
            }}
          >
            <span className="accent">›</span>
            <input
              autoFocus
              aria-label="Your answer"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="type the translation or just press Enter"
            />
          </form>
          <KeyHints hints={[['Enter', 'show answer', () => setPhase('answer')], ['Esc', 'finish', finish]]} />
        </>
      ) : (
        <>
          <div className="answer-box">
            <p className="bold">{card.translation}</p>
            {card.example && <p className="italic">{card.example}</p>}
            {typed.trim() !== '' &&
              (isSameAnswer(typed, card.translation) ? (
                <p className="green">✓ correct</p>
              ) : (
                <p className="red">Your answer: {typed}</p>
              ))}
          </div>
          <div className="block">
            <p>How well did you remember?</p>
            <ul className="grades">
              {[...GRADES].reverse().map((value) => (
                <li key={value} onClick={() => grade(value)} role="button">
                  <span className={`bold ${value >= 3 ? 'green' : 'red'}`}>{value}</span> {GRADE_LABELS[value].name}{' '}
                  <span className="dim">— {GRADE_LABELS[value].hint}</span>
                  {value === ENTER_GRADE && <span className="accent"> ← Enter</span>}
                </li>
              ))}
            </ul>
          </div>
          <KeyHints hints={[['0–5', 'grade'], ['Enter', `grade ${ENTER_GRADE}`], ['Esc', 'finish', finish]]} />
        </>
      )}
    </>
  );
}

function SessionSummary({ session, nextDueAt, onMenu }: { session: ReviewSession; nextDueAt: Date | undefined; onMenu: () => void }) {
  const grades = GRADES.filter((grade) => session.gradeCounts[grade] > 0);
  return (
    <>
      {session.reviewed === 0 ? (
        <p>Nothing to review. {nextDueAt ? `Next review: ${formatDate(nextDueAt)}.` : 'Add your first words.'}</p>
      ) : (
        <>
          <p className="green bold">Done for now! Words reviewed: {session.reviewed}</p>
          {grades.map((grade) => (
            <p key={grade} className="dim">
              {GRADE_LABELS[grade].name}: {session.gradeCounts[grade]}
            </p>
          ))}
          {nextDueAt && <p>Next review: {formatDate(nextDueAt)}.</p>}
        </>
      )}
      <KeyHints hints={[['Enter', 'menu', onMenu]]} />
    </>
  );
}
