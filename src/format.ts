/** Human-friendly Polish wording for intervals and numbers. */

export function formatInterval(days: number): string {
  const minutes = Math.round(days * 24 * 60);
  if (minutes < 1) return 'od razu';
  if (minutes < 60) return `za ${minutes} min`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `za ${hours} godz.`;

  const wholeDays = Math.round(days);
  if (wholeDays < 31) return `za ${wholeDays} ${pluralize(wholeDays, 'dzień', 'dni', 'dni')}`;

  const months = Math.round(days / 30.4);
  if (months < 12) return `za ${months} mies.`;

  const years = Math.round((days / 365) * 10) / 10;
  const unit = Number.isInteger(years) ? pluralize(years, 'rok', 'lata', 'lat') : 'roku'; // "1,5 roku"
  return `za ${String(years).replace('.', ',')} ${unit}`;
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

export function formatDate(date: Date): string {
  return date.toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' });
}

/** Polish has three plural forms: 1 słowo, 2–4 słowa, 5+ słów (but 22 słowa). */
export function pluralize(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) return few;
  return many;
}

export function countWords(count: number): string {
  return `${count} ${pluralize(count, 'słowo', 'słowa', 'słów')}`;
}
