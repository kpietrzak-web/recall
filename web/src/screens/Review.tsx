import { useEffect, useRef, useState } from 'react';
import { formatDate, formatInterval } from '../../../src/format.ts';
import { isSameAnswer, ReviewSession } from '../../../src/review-session.ts';
import { type Grade, GRADE_LABELS, GRADES, isGrade } from '../../../src/scheduler/index.ts';
import { useDeckState } from '../app-state.tsx';

/** The grade Enter gives on the answer screen: the usual "I knew it". */
const ENTER_GRADE: Grade = 4;

export function Review() {
  const { store, deck, scheduler, refresh } = useDeckState();
  const [session] = useState(() => new ReviewSession(store, scheduler, deck));
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState('');
  const [lastOutcome, setLastOutcome] = useState<string>();
  const card = session.current;

  function grade(value: Grade) {
    if (!card) return;
    const { schedule, comesBack } = session.grade(value);
    setLastOutcome(`“${card.word}”: ${comesBack ? 'comes back later in this session' : `next review ${formatInterval(schedule.intervalDays)}`}`);
    setTyped('');
    setRevealed(false);
    refresh();
  }

  // Digits grade, Enter gives ENTER_GRADE, once the answer is showing.
  const gradeRef = useRef(grade);
  gradeRef.current = grade;
  useEffect(() => {
    if (!revealed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const value = event.key === 'Enter' ? ENTER_GRADE : Number(event.key);
      if ((event.key === 'Enter' || /^\d$/.test(event.key)) && isGrade(value)) {
        event.preventDefault();
        gradeRef.current(value);
      }
    };
    // Defer so the Enter that revealed the answer doesn't also grade it.
    const timer = setTimeout(() => window.addEventListener('keydown', onKey));
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [revealed]);

  if (!card) return <SessionSummary session={session} nextDueAt={store.nextDueAt(deck.id)} />;

  return (
    <section className="review">
      {lastOutcome && <p className="muted outcome">→ {lastOutcome}</p>}
      <p className="muted">
        Word {session.reviewed + 1} · {session.remaining} more after this one
      </p>

      <div className="card">
        <div className="word">{card.word}</div>
        {card.pronunciation && <div className="pronunciation">[{card.pronunciation}]</div>}
      </div>

      {!revealed ? (
        <form
          className="answer-form"
          onSubmit={(event) => {
            event.preventDefault();
            setRevealed(true);
          }}
        >
          <input
            autoFocus
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Type the translation, or just press Enter"
            aria-label="Your answer"
          />
          <button type="submit">Show answer</button>
        </form>
      ) : (
        <>
          <div className="answer">
            <div className="translation">{card.translation}</div>
            {card.example && <div className="example">{card.example}</div>}
            {typed.trim() !== '' &&
              (isSameAnswer(typed, card.translation) ? (
                <div className="correct">✓ correct</div>
              ) : (
                <div className="wrong">Your answer: {typed}</div>
              ))}
          </div>

          <p>How well did you remember?</p>
          <div className="grades">
            {[...GRADES].reverse().map((value) => (
              <button
                key={value}
                className={`grade ${value >= 3 ? 'pass' : 'fail'}${value === ENTER_GRADE ? ' default' : ''}`}
                onClick={() => grade(value)}
              >
                <span className="grade-number">{value}</span>
                <span className="grade-name">{GRADE_LABELS[value].name}</span>
                <span className="grade-hint">{GRADE_LABELS[value].hint}</span>
                {value === ENTER_GRADE && <span className="key">Enter</span>}
              </button>
            ))}
          </div>
          <p className="muted keys">Keys: 0–5 to grade, Enter for {ENTER_GRADE}</p>
        </>
      )}
    </section>
  );
}

function SessionSummary({ session, nextDueAt }: { session: ReviewSession; nextDueAt: Date | undefined }) {
  const grades = GRADES.filter((grade) => session.gradeCounts[grade] > 0);
  const next = nextDueAt ? <p>Next review: {formatDate(nextDueAt)}.</p> : <p>Add your first words to start.</p>;

  if (session.reviewed === 0) {
    return (
      <section className="review empty">
        <h2>Nothing to review right now</h2>
        {next}
      </section>
    );
  }
  return (
    <section className="review empty">
      <h2>Done for now! Words reviewed: {session.reviewed}</h2>
      <ul className="muted">
        {grades.map((grade) => (
          <li key={grade}>
            {GRADE_LABELS[grade].name}: {session.gradeCounts[grade]}
          </li>
        ))}
      </ul>
      {next}
    </section>
  );
}
