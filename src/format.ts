/** Human-friendly wording for intervals, dates and counts. */

/** How far away a day is, given in whole days. */
export function formatInterval(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 31) return `in ${days} days`;

  const months = Math.round(days / 30.4);
  if (months < 12) return `in ${months} ${pluralize(months, 'month', 'months')}`;

  const years = Math.round((days / 365) * 10) / 10;
  return `in ${years} ${pluralize(years, 'year', 'years')}`;
}

/** A calendar day such as "Fri 18 Dec"; the year is added once it differs from `today`'s. */
export function formatDayLabel(date: Date, today: Date): string {
  const sameYear = date.getFullYear() === today.getFullYear();
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).replace(',', '');
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

export function pluralize(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export function countWords(count: number): string {
  return `${count} ${pluralize(count, 'word', 'words')}`;
}
