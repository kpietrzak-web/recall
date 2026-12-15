import { isFailedRecall, type Grade } from './grades.ts';
import { addDays, type Schedule, type Scheduler } from './scheduler.ts';

/**
 * The classic SuperMemo-2 algorithm (Wozniak, 1987), which uses the same
 * 0–5 scale natively. Simple and predictable; kept as an alternative to FSRS.
 */

interface Sm2Memory {
  /** Successful reviews in a row since the last failure. */
  repetitions: number;
  /** How quickly intervals grow; never below 1.3. */
  easiness: number;
}

const INITIAL_EASINESS = 2.5;
const MINIMUM_EASINESS = 1.3;

export function createSm2Scheduler(): Scheduler {
  return {
    name: 'sm2',

    newSchedule(now) {
      return toSchedule({ repetitions: 0, easiness: INITIAL_EASINESS }, 0, now);
    },

    review(schedule, grade, now) {
      const memory = readMemory(schedule);
      const easiness = nextEasiness(memory.easiness, grade);

      if (isFailedRecall(grade)) {
        return toSchedule({ repetitions: 0, easiness }, 1, now);
      }

      const repetitions = memory.repetitions + 1;
      const intervalDays = nextInterval(repetitions, schedule.intervalDays, easiness);
      return toSchedule({ repetitions, easiness }, intervalDays, now);
    },
  };
}

function nextInterval(repetitions: number, previousInterval: number, easiness: number): number {
  if (repetitions === 1) return 1;
  if (repetitions === 2) return 6;
  return Math.round(previousInterval * easiness);
}

function nextEasiness(easiness: number, grade: Grade): number {
  const distanceFromPerfect = 5 - grade;
  const updated = easiness + 0.1 - distanceFromPerfect * (0.08 + distanceFromPerfect * 0.02);
  return Math.max(MINIMUM_EASINESS, updated);
}

function toSchedule(memory: Sm2Memory, intervalDays: number, now: Date): Schedule {
  return { dueAt: addDays(now, intervalDays), intervalDays, memory: { ...memory } };
}

function readMemory(schedule: Schedule): Sm2Memory {
  const memory = schedule.memory as Partial<Sm2Memory> | null;
  return {
    repetitions: memory?.repetitions ?? 0,
    easiness: memory?.easiness ?? INITIAL_EASINESS,
  };
}
