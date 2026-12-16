import { describe, expect, it } from 'vitest';
import { countWords, formatDayLabel, formatInterval } from '../src/format.ts';

describe('formatInterval', () => {
  it('picks a unit that reads naturally', () => {
    expect(formatInterval(0)).toBe('right away');
    expect(formatInterval(10 / 1440)).toBe('in 10 min');
    expect(formatInterval(5 / 24)).toBe('in 5 h');
    expect(formatInterval(1)).toBe('in 1 day');
    expect(formatInterval(4.4)).toBe('in 4 days');
    expect(formatInterval(92)).toBe('in 3 months');
    expect(formatInterval(365)).toBe('in 1 year');
    expect(formatInterval(1.5 * 365)).toBe('in 1.5 years');
  });
});

describe('formatDayLabel', () => {
  it('shows the weekday and date, with the year only when it changes', () => {
    const today = new Date(2026, 11, 15, 16, 30);
    expect(formatDayLabel(new Date(2026, 11, 15), today)).toBe('Tue 15 Dec');
    expect(formatDayLabel(new Date(2026, 11, 18), today)).toBe('Fri 18 Dec');
    expect(formatDayLabel(new Date(2027, 0, 4), today)).toBe('Mon 4 Jan 2027');
  });
});

describe('countWords', () => {
  it('uses singular only for one', () => {
    expect([0, 1, 2].map(countWords)).toEqual(['0 words', '1 word', '2 words']);
  });
});
