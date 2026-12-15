import { createFsrsScheduler } from './fsrs.ts';
import { SCHEDULER_NAMES, type Scheduler, type SchedulerName } from './scheduler.ts';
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

export type Schedulers = Record<SchedulerName, Scheduler>;

/** Every available algorithm, ready to use; for UIs that switch decks on the fly. */
export async function loadSchedulers(): Promise<Schedulers> {
  const entries = await Promise.all(SCHEDULER_NAMES.map(async (name) => [name, await createScheduler(name)] as const));
  return Object.fromEntries(entries) as Schedulers;
}
