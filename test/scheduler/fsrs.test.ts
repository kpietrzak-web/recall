import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import { createFsrsScheduler, toFsrsRating } from '../../src/scheduler/fsrs.ts';
import type { Grade, Scheduler } from '../../src/scheduler/index.ts';

describe('FSRS scheduler', () => {
  it('maps the 0–5 scale onto the four FSRS buttons', () => {
    expect([0, 1, 2, 3, 4, 5].map((grade) => toFsrsRating(grade as 0))).toEqual([
      Rating.Again,
      Rating.Again,
      Rating.Again,
      Rating.Hard,
      Rating.Good,
      Rating.Easy,
    ]);
  });

  it('brings a forgotten word back within minutes, not days', async () => {
    const scheduler = await createFsrsScheduler();
    const now = new Date('2026-01-01T09:00:00Z');
    const learned = scheduler.review(scheduler.newSchedule(now), 4, now);
    const forgotten = scheduler.review(learned, 0, learned.dueAt);

    const minutesUntilDue = (forgotten.dueAt.getTime() - learned.dueAt.getTime()) / 60_000;
    expect(minutesUntilDue).toBeLessThanOrEqual(10);
  });

  it('is deterministic when fuzz is off', async () => {
    const scheduler = await createFsrsScheduler({ fuzz: false });
    const now = new Date('2026-01-01T09:00:00Z');
    const first = scheduler.review(scheduler.newSchedule(now), 4, now);
    const second = scheduler.review(scheduler.newSchedule(now), 4, now);
    expect(second.dueAt).toEqual(first.dueAt);
  });

  it('schedules further ahead with a lower desired retention', async () => {
    const relaxed = await createFsrsScheduler({ desiredRetention: 0.8, gradualGrowth: false });
    const strict = await createFsrsScheduler({ desiredRetention: 0.95, gradualGrowth: false });
    const now = new Date('2026-01-01T09:00:00Z');

    const relaxedSchedule = relaxed.review(relaxed.newSchedule(now), 4, now);
    const strictSchedule = strict.review(strict.newSchedule(now), 4, now);
    expect(relaxedSchedule.intervalDays).toBeGreaterThan(strictSchedule.intervalDays);
  });

  describe('gradual growth, as in Full Recall', () => {
    const start = new Date('2026-01-01T09:00:00Z');

    function intervalsForStreak(scheduler: Scheduler, grade: Grade, length: number): number[] {
      let schedule = scheduler.newSchedule(start);
      const intervals: number[] = [];
      for (let i = 0; i < length; i++) {
        schedule = scheduler.review(schedule, grade, schedule.dueAt);
        intervals.push(schedule.intervalDays);
      }
      return intervals;
    }

    it('gives a new word at most 2 days for a 5 and 1 day for a 4', async () => {
      const scheduler = await createFsrsScheduler();
      expect(intervalsForStreak(scheduler, 5, 1)).toEqual([2]);
      expect(intervalsForStreak(scheduler, 4, 1)).toEqual([1]);
    });

    it('needs a streak of 5s to reach two months', async () => {
      const scheduler = await createFsrsScheduler();
      expect(intervalsForStreak(scheduler, 5, 5)).toEqual([2, 6, 18, 54, 162]);
    });

    it('starts a forgotten word over with short intervals', async () => {
      const scheduler = await createFsrsScheduler();
      let schedule = scheduler.newSchedule(start);
      for (const grade of [5, 5, 5, 0] as Grade[]) schedule = scheduler.review(schedule, grade, schedule.dueAt);
      const relearned = scheduler.review(schedule, 4, schedule.dueAt);
      expect(relearned.intervalDays).toBeLessThanOrEqual(2); // not back to 54 days
    });

    it('lets FSRS choose freely when switched off', async () => {
      const scheduler = await createFsrsScheduler({ gradualGrowth: false });
      expect(intervalsForStreak(scheduler, 5, 1)[0]).toBeGreaterThan(2);
    });
  });
});
