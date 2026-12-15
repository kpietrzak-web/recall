import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import { createFsrsScheduler, toFsrsRating } from '../../src/scheduler/fsrs.ts';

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
    const relaxed = await createFsrsScheduler({ desiredRetention: 0.8 });
    const strict = await createFsrsScheduler({ desiredRetention: 0.95 });
    const now = new Date('2026-01-01T09:00:00Z');

    const relaxedSchedule = relaxed.review(relaxed.newSchedule(now), 4, now);
    const strictSchedule = strict.review(strict.newSchedule(now), 4, now);
    expect(relaxedSchedule.intervalDays).toBeGreaterThan(strictSchedule.intervalDays);
  });
});
