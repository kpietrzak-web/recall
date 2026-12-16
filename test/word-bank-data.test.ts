import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseWordBank } from '../src/word-bank.ts';

const text = readFileSync(new URL('../src/word-banks/english-pt-br.tsv', import.meta.url), 'utf8');
const bank = parseWordBank('English for Brazilians', '', text);

describe('the English for Brazilians word bank', () => {
  it('has 3000 words, each once', () => {
    expect(bank.words).toHaveLength(3000);
    const seen = new Set(bank.words.map((word) => word.word.toLocaleLowerCase()));
    expect(seen.size).toBe(3000);
  });

  it('fills every column: translation, example with its translation, pronunciation', () => {
    const incomplete = bank.words.filter(
      (word) => !word.translation || !/\(.+\)$/.test(word.example) || !word.pronunciation,
    );
    expect(incomplete.map((word) => word.word)).toEqual([]);
  });

  it('marks the stressed syllable in every pronunciation', () => {
    // A syllable written in capitals, e.g. "UÓ-ter" or "É-ko"; one-syllable words are all capitals.
    const stressed = /(^|-)[^-]*\p{Lu}[^-]*(-|$)/u;
    const unstressed = bank.words.filter((word) => !stressed.test(word.pronunciation));
    expect(unstressed.map((word) => word.word)).toEqual([]);
  });

  it('starts with the basics', () => {
    const first100 = bank.words.slice(0, 100).map((word) => word.word);
    for (const basic of ['the', 'be', 'you', 'I', 'have', 'go']) expect(first100).toContain(basic);
  });
});
