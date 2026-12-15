import { describe, expect, it } from 'vitest';
import { parseWordList } from '../src/word-list.ts';

describe('parseWordList', () => {
  it('reads tab-separated words, translations and optional examples', () => {
    const text = '# portugalski\nolá\tcześć\tOlá, tudo bem?\to-LA\n\nadeus\tdo widzenia\r\nsó słowo\n';
    expect(parseWordList(text)).toEqual({
      words: [
        { word: 'olá', translation: 'cześć', example: 'Olá, tudo bem?', pronunciation: 'o-LA' },
        { word: 'adeus', translation: 'do widzenia', example: '', pronunciation: '' },
      ],
      invalidLines: [5],
    });
  });
});
