import { describe, expect, it } from 'vitest';
import { createSm2Scheduler } from '../../src/scheduler/sm2.ts';
import type { Grade, Schedule } from '../../src/scheduler/index.ts';

const scheduler = createSm2Scheduler();
const start = new Date('2026-01-01T09:00:00Z');

function reviewInSequence(grades: Grade[]): Schedule {
  let schedule = scheduler.newSchedule(start);
  for (const grade of grades) {
    schedule = scheduler.review(schedule, grade, schedule.dueAt);
  }
  return schedule;
}

describe('SM-2 scheduler', () => {
  it('follows the textbook 1, 6, then interval × easiness progression', () => {
    expect(reviewInSequence([4]).intervalDays).toBe(1);
    expect(reviewInSequence([4, 4]).intervalDays).toBe(6);
    expect(reviewInSequence([4, 4, 4]).intervalDays).toBe(15); // 6 × 2.5
  });

  it('keeps easiness unchanged for grade 4 and raises it for grade 5', () => {
    expect(reviewInSequence([4]).memory).toMatchObject({ easiness: 2.5 });
    expect(reviewInSequence([5]).memory).toMatchObject({ easiness: 2.6 });
  });

  it('starts over after a failed recall', () => {
    const schedule = reviewInSequence([4, 4, 4, 1]);
    expect(schedule.intervalDays).toBe(1);
    expect(schedule.memory).toMatchObject({ repetitions: 0 });
  });

  it('never lets easiness fall below 1.3', () => {
    const schedule = reviewInSequence([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(schedule.memory).toMatchObject({ easiness: 1.3 });
  });
});
