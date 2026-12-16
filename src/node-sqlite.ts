import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SqlDatabase, SqlValue } from './sql.ts';
import { Store } from './store.ts';

/** Opens (and creates, if needed) the SQLite file at `path`; ':memory:' keeps it in memory. */
export function openStore(path: string): Store {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  return new Store(nodeDatabase(new DatabaseSync(path)));
}

function nodeDatabase(db: DatabaseSync): SqlDatabase {
  return {
    exec: (sql) => db.exec(sql),
    get: (sql, params: SqlValue[] = []) => db.prepare(sql).get(...params) as Record<string, SqlValue> | undefined,
    all: (sql, params: SqlValue[] = []) => db.prepare(sql).all(...params) as Record<string, SqlValue>[],
    run: (sql, params: SqlValue[] = []) => void db.prepare(sql).run(...params),
    close: () => db.close(),
  };
}
