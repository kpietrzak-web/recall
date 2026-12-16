import { homedir } from 'node:os';
import { join } from 'node:path';

/** Where the database lives unless `--db` says otherwise. Override with RECALL_DB. */
export function defaultDatabasePath(): string {
  return process.env.RECALL_DB ?? join(homedir(), '.recall', 'recall.db');
}

export { CURRENT_DECK_SETTING } from './decks.ts';
