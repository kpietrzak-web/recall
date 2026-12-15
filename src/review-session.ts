import * as ui from '@clack/prompts';
import { styleText } from 'node:util';
import { formatInterval } from './format.ts';
import { ReviewQueue } from './review-queue.ts';
import { GRADE_LABELS, GRADES, type Grade, type Scheduler } from './scheduler/index.ts';
import type { Card, Deck, Store } from './store.ts';

export interface ReviewSessionOptions {
  store: Store;
  scheduler: Scheduler;
  deck: Deck;
  limit?: number;
}

export interface ReviewSessionResult {
  reviewed: number;
  gradeCounts: Record<Grade, number>;
  stoppedEarly: boolean;
}

/** Shows due words one by one, asks for a 0–5 grade and saves the new schedule. */
export async function runReviewSession(options: ReviewSessionOptions): Promise<ReviewSessionResult> {
  const { store, scheduler, deck, limit } = options;
  const queue = new ReviewQueue(store.dueCards(deck.id, new Date(), limit));
  const result: ReviewSessionResult = {
    reviewed: 0,
    gradeCounts: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    stoppedEarly: false,
  };

  for (let card = queue.next(); card; card = queue.next()) {
    const grade = await askForGrade(card, queue.remaining);
    if (grade === undefined) {
      result.stoppedEarly = true;
      break;
    }

    const now = new Date();
    const schedule = scheduler.review(card.schedule, grade, now);
    store.recordReview(card.id, grade, schedule, now);
    result.reviewed++;
    result.gradeCounts[grade]++;

    const comesBack = queue.requeueIfDueSoon(card, schedule, now);
    ui.log.info(comesBack ? 'Wróci jeszcze w tej sesji.' : `Następna powtórka ${formatInterval(schedule.intervalDays)}.`);
  }

  return result;
}

/** Returns undefined when the user cancels with Ctrl+C or Esc. */
async function askForGrade(card: Card, remainingAfterThis: number): Promise<Grade | undefined> {
  const answer = await ui.text({
    message: `${card.word}  ${styleText('dim', `(zostało jeszcze ${remainingAfterThis})`)}`,
    placeholder: 'wpisz tłumaczenie albo naciśnij Enter, żeby zobaczyć odpowiedź',
  });
  if (ui.isCancel(answer)) return undefined;

  ui.note(revealText(card, answer ?? ''), 'Odpowiedź');

  const choice = await ui.selectKey({
    message: 'Jak dobrze pamiętałeś? (naciśnij 0–5)',
    options: GRADES.map((grade) => ({
      value: String(grade),
      label: `${grade} ${GRADE_LABELS[grade].name}`,
      hint: GRADE_LABELS[grade].hint,
    })),
  });
  if (ui.isCancel(choice)) return undefined;

  return Number(choice) as Grade;
}

function revealText(card: Card, typedAnswer: string): string {
  const lines = [card.translation];
  if (card.example) lines.push('', styleText('italic', card.example));
  if (typedAnswer.trim()) {
    lines.push('', isSameAnswer(typedAnswer, card.translation) ? '✓ zgadza się' : `Twoja odpowiedź: ${typedAnswer}`);
  }
  return lines.join('\n');
}

/** Ignores case, surrounding spaces and accents, so "voce" matches "você". */
export function isSameAnswer(typed: string, expected: string): boolean {
  const normalize = (text: string) =>
    text.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLocaleLowerCase('pl');
  return normalize(typed) === normalize(expected);
}
