import { describe, expect, it } from 'vitest';
import { countWords, formatInterval } from '../src/format.ts';

describe('formatInterval', () => {
  it('picks a unit that reads naturally', () => {
    expect(formatInterval(0)).toBe('od razu');
    expect(formatInterval(10 / 1440)).toBe('za 10 min');
    expect(formatInterval(5 / 24)).toBe('za 5 godz.');
    expect(formatInterval(1)).toBe('za 1 dzień');
    expect(formatInterval(4.4)).toBe('za 4 dni');
    expect(formatInterval(92)).toBe('za 3 mies.');
    expect(formatInterval(365)).toBe('za 1 rok');
    expect(formatInterval(1.5 * 365)).toBe('za 1,5 roku');
    expect(formatInterval(3 * 365)).toBe('za 3 lata');
  });
});

describe('countWords', () => {
  it('uses the right Polish plural form', () => {
    expect([1, 2, 5, 12, 22, 25].map(countWords)).toEqual([
      '1 słowo',
      '2 słowa',
      '5 słów',
      '12 słów',
      '22 słowa',
      '25 słów',
    ]);
  });
});
