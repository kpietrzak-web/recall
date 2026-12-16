import type { Database, SqlValue as SqlJsValue } from 'sql.js';
import type { SqlDatabase, SqlValue } from '../../src/sql.ts';

/**
 * Wraps a sql.js database in the interface the store uses.
 * `onWrite` fires after every statement that may have changed data,
 * so the caller can save the database file.
 */
export function sqlJsDatabase(db: Database, onWrite: () => void = () => {}): SqlDatabase {
  function query(sql: string, params: SqlValue[]): Record<string, SqlValue>[] {
    const statement = db.prepare(sql, params as SqlJsValue[]);
    try {
      const rows: Record<string, SqlValue>[] = [];
      while (statement.step()) rows.push(statement.getAsObject() as Record<string, SqlValue>);
      return rows;
    } finally {
      statement.free();
    }
  }

  return {
    exec(sql) {
      db.exec(sql);
      onWrite();
    },
    get(sql, params = []) {
      const [row] = query(sql, params);
      if (!/^\s*select/i.test(sql)) onWrite(); // INSERT … RETURNING
      return row;
    },
    all: (sql, params = []) => query(sql, params),
    run(sql, params = []) {
      db.run(sql, params as SqlJsValue[]);
      onWrite();
    },
    close: () => db.close(),
  };
}
