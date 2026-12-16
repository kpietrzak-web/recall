/** A value SQLite can store and return in the columns this app uses. */
export type SqlValue = string | number | null;

/**
 * The few SQLite operations the store needs, so the same queries run on
 * Node's built-in `node:sqlite` in the terminal and on sql.js in the browser.
 */
export interface SqlDatabase {
  /** Runs one or more statements that return nothing. */
  exec(sql: string): void;
  /** The first row of the result, or undefined. */
  get(sql: string, params?: SqlValue[]): Record<string, SqlValue> | undefined;
  /** Every row of the result. */
  all(sql: string, params?: SqlValue[]): Record<string, SqlValue>[];
  /** Runs a statement for its effect. */
  run(sql: string, params?: SqlValue[]): void;
  close(): void;
}
