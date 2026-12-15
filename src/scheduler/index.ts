import { createFsrsScheduler } from './fsrs.ts';
import type { Scheduler, SchedulerName } from './scheduler.ts';
import { createSm2Scheduler } from './sm2.ts';

export * from './grades.ts';
export * from './scheduler.ts';

/** The one place that knows which algorithms exist. */
export async function createScheduler(name: SchedulerName): Promise<Scheduler> {
  switch (name) {
    case 'fsrs':
      return createFsrsScheduler({ fuzz: true });
    case 'sm2':
      return createSm2Scheduler();
  }
}
