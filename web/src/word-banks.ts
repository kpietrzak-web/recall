import { parseWordBank, type WordBank } from '../../src/word-bank.ts';

/** Ready-made word lists the app offers; each is downloaded only when first needed. */
export const WORD_BANKS: Array<{ label: string; load: () => Promise<WordBank> }> = [
  {
    label: 'English for Brazilians',
    load: async () => {
      const { default: text } = await import('../../src/word-banks/english-pt-br.tsv?raw');
      return parseWordBank(
        'English for Brazilians',
        'The most useful English words first, with Brazilian Portuguese translations, examples and pronunciation.',
        text,
      );
    },
  },
];
