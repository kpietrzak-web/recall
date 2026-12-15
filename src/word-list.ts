import type { WordFields } from './store.ts';

/**
 * Parses a plain word list for bulk adding: one word per line,
 * `word<TAB>translation[<TAB>example[<TAB>pronunciation]]`. Easy to produce from a spreadsheet.
 * Empty lines and lines starting with `#` are ignored.
 */
export function parseWordList(text: string): { words: WordFields[]; invalidLines: number[] } {
  const words: WordFields[] = [];
  const invalidLines: number[] = [];

  text.split(/\r?\n/).forEach((line, index) => {
    if (line.trim() === '' || line.trimStart().startsWith('#')) return;

    const [word = '', translation = '', example = '', pronunciation = ''] = line.split('\t').map((part) => part.trim());
    if (word === '' || translation === '') {
      invalidLines.push(index + 1);
      return;
    }
    words.push({ word, translation, example, pronunciation });
  });

  return { words, invalidLines };
}
