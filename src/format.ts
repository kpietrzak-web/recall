/** Human-friendly wording for intervals, dates and counts. */

export function formatInterval(days: number): string {
  const minutes = Math.round(days * 24 * 60);
  if (minutes < 1) return 'right away';
  if (minutes < 60) return `in ${minutes} min`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} h`;

  const wholeDays = Math.round(days);
  if (wholeDays < 31) return `in ${wholeDays} ${pluralize(wholeDays, 'day', 'days')}`;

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

export function formatDate(date: Date): string {
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export function pluralize(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export function countWords(count: number): string {
  return `${count} ${pluralize(count, 'word', 'words')}`;
}
