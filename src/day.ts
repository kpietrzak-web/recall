/**
 * The app plans in whole days, never in hours or minutes: a word is for today or for
 * a later day. A day starts at 4 a.m. local time, so a late evening still counts as today.
 */

export const DAY_STARTS_AT_HOUR = 4;

/** The moment the day containing `date` started, or the one `plusDays` later. */
export function startOfDay(date: Date, plusDays = 0): Date {
  const beforeDayStart = date.getHours() < DAY_STARTS_AT_HOUR ? 1 : 0;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - beforeDayStart + plusDays, DAY_STARTS_AT_HOUR);
}

/** Whole days from `from` to `to`; rounding absorbs daylight-saving hour shifts. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);
}
