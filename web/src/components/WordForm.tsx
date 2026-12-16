import { useState } from 'react';
import type { WordFields } from '../../../src/store.ts';

interface WordFormProps {
  initial: WordFields;
  submitLabel: string;
  onSubmit: (fields: WordFields) => void;
  onCancel?: () => void;
}

/** Word, pronunciation, translation and example; word and translation are required. */
export function WordForm({ initial, submitLabel, onSubmit, onCancel }: WordFormProps) {
  const [fields, setFields] = useState(initial);
  const set = (key: keyof WordFields) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setFields({ ...fields, [key]: event.target.value });
  const trimmed: WordFields = {
    word: fields.word.trim(),
    translation: fields.translation.trim(),
    example: fields.example.trim(),
    pronunciation: fields.pronunciation.trim(),
  };

  return (
    <form
      className="word-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (trimmed.word && trimmed.translation) onSubmit(trimmed);
      }}
    >
      <label>
        Word
        <input autoFocus value={fields.word} onChange={set('word')} required />
      </label>
      <label>
        Pronunciation <span className="muted">(optional)</span>
        <input value={fields.pronunciation} onChange={set('pronunciation')} placeholder="e.g. o-bri-GA-du" />
      </label>
      <label>
        Translation
        <input value={fields.translation} onChange={set('translation')} required placeholder="alternatives separated by ;" />
      </label>
      <label>
        Example <span className="muted">(optional)</span>
        <input value={fields.example} onChange={set('example')} />
      </label>
      <div className="actions">
        <button type="submit" className="primary">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
