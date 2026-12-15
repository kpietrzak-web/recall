import { homedir } from 'node:os';
import { join } from 'node:path';

/** Where the database lives unless `--db` says otherwise. Override with RECALL_DB. */
export function defaultDatabasePath(): string {
  return process.env.RECALL_DB ?? join(homedir(), '.recall', 'recall.db');
}

/** Settings key holding the name of the deck used when `--deck` is omitted. */
export const CURRENT_DECK_SETTING = 'current-deck';
