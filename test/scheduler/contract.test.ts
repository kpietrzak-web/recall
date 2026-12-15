import { describe, expect, it } from 'vitest';
import { createFsrsScheduler } from '../../src/scheduler/fsrs.ts';
import { createSm2Scheduler } from '../../src/scheduler/sm2.ts';
import type { Grade, Schedule, Scheduler } from '../../src/scheduler/index.ts';

/**
 * Behaviour every scheduler must share, the way Full Recall behaves:
 * a well-remembered word comes back later, a forgotten one comes back soon.
 */

const schedulers: Array<[string, () => Promise<Scheduler> | Scheduler]> = [
  ['fsrs', () => createFsrsScheduler({ fuzz: false })],
  ['sm2', () => createSm2Scheduler()],
];

const start = new Date('2026-01-01T09:00:00Z');

function reviewOnTime(scheduler: Scheduler, grades: Grade[]): Schedule {
  let schedule = scheduler.newSchedule(start);
  for (const grade of grades) {
    schedule = scheduler.review(schedule, grade, schedule.dueAt);
  }
  return schedule;
}

describe.each(schedulers)('%s scheduler contract', (_name, create) => {
  it('makes a new card due immediately', async () => {
    const scheduler = await create();
    expect(scheduler.newSchedule(start).dueAt.getTime()).toBeLessThanOrEqual(start.getTime());
  });

  it('never schedules a higher grade sooner than a lower one', async () => {
    const scheduler = await create();
    const established = reviewOnTime(scheduler, [4, 4, 4]);
    const intervals = ([0, 1, 2, 3, 4, 5] as Grade[]).map(
      (grade) => scheduler.review(established, grade, established.dueAt).intervalDays,
    );
    expect(intervals).toEqual([...intervals].sort((a, b) => a - b));
  });

  it('brings a forgotten word back within a day', async () => {
    const scheduler = await create();
    const forgotten = reviewOnTime(scheduler, [4, 4, 4, 0]);
    expect(forgotten.intervalDays).toBeLessThanOrEqual(1);
  });

  it('grows the interval while you keep remembering', async () => {
    const scheduler = await create();
    const intervals = [1, 2, 3, 4, 5].map(
      (count) => reviewOnTime(scheduler, Array<Grade>(count).fill(4)).intervalDays,
    );
    for (let i = 1; i < intervals.length; i++) {
      expect(intervals[i]).toBeGreaterThan(intervals[i - 1]!);
    }
  });

  it('keeps its memory intact through a JSON round trip', async () => {
    const scheduler = await create();
    const schedule = reviewOnTime(scheduler, [4, 5]);
    const restored: Schedule = {
      ...schedule,
      memory: JSON.parse(JSON.stringify(schedule.memory)),
    };
    const next = scheduler.review(schedule, 4, schedule.dueAt);
    const nextFromRestored = scheduler.review(restored, 4, schedule.dueAt);
    expect(nextFromRestored.dueAt).toEqual(next.dueAt);
  });
});
