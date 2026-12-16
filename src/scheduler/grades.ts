/**
 * The 0–5 grade scale, as in Full Recall and SuperMemo.
 *
 * A grade says how well you remembered the word, and with it whether the
 * last interval was right: 4 means "just right", 5 "could have been longer",
 * 3 and below "was too long". Grades 0–2 count as a failed recall.
 */
export const GRADES = [0, 1, 2, 3, 4, 5] as const;

export type Grade = (typeof GRADES)[number];

export const FAILED_RECALL_THRESHOLD = 3;

export const GRADE_LABELS: Record<Grade, { name: string; hint: string }> = {
  0: { name: 'Blackout', hint: 'no memory at all' },
  1: { name: 'Wrong', hint: "didn't remember, but the answer looks familiar" },
  2: { name: 'Almost', hint: 'wrong, but close' },
  3: { name: 'Hard', hint: 'remembered with real effort' },
  4: { name: 'Good', hint: 'remembered; the interval was right' },
  5: { name: 'Perfect', hint: 'instantly; could have waited longer' },
};

export function isGrade(value: unknown): value is Grade {
  return typeof value === 'number' && (GRADES as readonly number[]).includes(value);
}

export function isFailedRecall(grade: Grade): boolean {
  return grade < FAILED_RECALL_THRESHOLD;
}
