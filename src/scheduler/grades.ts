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
  0: { name: 'Pustka', hint: 'nic nie pamiętam' },
  1: { name: 'Źle', hint: 'nie pamiętam, ale odpowiedź brzmi znajomo' },
  2: { name: 'Prawie', hint: 'pomyliłem się, ale byłem blisko' },
  3: { name: 'Z trudem', hint: 'pamiętam, ale z dużym wysiłkiem' },
  4: { name: 'Dobrze', hint: 'pamiętam, odstęp był w sam raz' },
  5: { name: 'Idealnie', hint: 'od razu, mogło być później' },
};

export function isGrade(value: unknown): value is Grade {
  return typeof value === 'number' && (GRADES as readonly number[]).includes(value);
}

export function isFailedRecall(grade: Grade): boolean {
  return grade < FAILED_RECALL_THRESHOLD;
}
