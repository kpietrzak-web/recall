import { describe, expect, it } from 'vitest';
import { daysBetween, startOfDay } from '../src/day.ts';

describe('day', () => {
  it('starts at 4 a.m., so the night still belongs to the previous day', () => {
    const thursday = new Date(2026, 11, 17, 4);
    expect(startOfDay(new Date(2026, 11, 17, 4, 0))).toEqual(thursday);
    expect(startOfDay(new Date(2026, 11, 17, 23, 59))).toEqual(thursday);
    expect(startOfDay(new Date(2026, 11, 18, 3, 59))).toEqual(thursday);
    expect(startOfDay(new Date(2026, 11, 18, 3, 59), 1)).toEqual(new Date(2026, 11, 18, 4));
  });

  it('counts days by the 4 a.m. boundary, not by hours', () => {
    const evening = new Date(2026, 11, 17, 23, 0);
    expect(daysBetween(evening, new Date(2026, 11, 18, 3, 59))).toBe(0);
    expect(daysBetween(evening, new Date(2026, 11, 18, 4, 0))).toBe(1);
    expect(daysBetween(new Date(2026, 2, 1, 12), new Date(2026, 3, 1, 12))).toBe(31); // across a clock change
  });
});
