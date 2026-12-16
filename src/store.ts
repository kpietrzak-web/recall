import type { Grade, Json, Schedule, SchedulerName } from './scheduler/index.ts';
import type { SqlDatabase, SqlValue } from './sql.ts';

export interface Deck {
  id: number;
  name: string;
  scheduler: SchedulerName;
  createdAt: Date;
}

export interface DeckSummary extends Deck {
  cardCount: number;
  dueCount: number;
}

export interface WordFields {
  word: string;
  translation: string;
  example: string;
  /** How to say the word, written the way a Polish speaker would read it. Optional. */
  pronunciation: string;
}

export interface Card extends WordFields {
  id: number;
  deckId: number;
  createdAt: Date;
  schedule: Schedule;
}

export interface Review {
  grade: Grade;
  reviewedAt: Date;
  intervalDays: number;
}

export interface DeckStats {
  cardCount: number;
  dueNow: number;
  neverReviewed: number;
  reviewedToday: number;
  /** Share of reviews in the last 30 days graded 3 or higher; null with no reviews. */
  recentRecallRate: number | null;
  /** How many cards fall due on each of the next 7 days (index 0 = today). */
  dueNextWeek: number[];
}

export interface DayForecast {
  /** Midnight (local time) at the start of the day. */
  date: Date;
  /** Words due that day. Today also counts everything already overdue. */
  count: number;
}

/**
 * Everything the app keeps, in a single SQLite database.
 * The database comes from outside (a file in the terminal, the browser's storage
 * in the web app), so this class holds only the queries.
 *
 * Dates are stored as ISO 8601 strings in UTC, so they sort correctly as text.
 * A card's scheduler memory is stored as JSON and never interpreted here.
 */
export class Store {
  private readonly db: SqlDatabase;

  constructor(db: SqlDatabase) {
    this.db = db;
    this.db.exec('PRAGMA foreign_keys = ON');
    migrate(this.db);
  }

  close(): void {
    this.db.close();
  }

  /** Runs `work` atomically: either all of its writes land or none do. */
  transaction<T>(work: () => T): T {
    this.db.exec('BEGIN');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  /** Typed shorthands for queries; the row types mirror the schema below. */
  private one<Row>(sql: string, ...params: SqlValue[]): Row | undefined {
    return this.db.get(sql, params) as Row | undefined;
  }

  private many<Row>(sql: string, ...params: SqlValue[]): Row[] {
    return this.db.all(sql, params) as Row[];
  }

  private run(sql: string, ...params: SqlValue[]): void {
    this.db.run(sql, params);
  }

  // ── Decks ────────────────────────────────────────────────────────────────

  createDeck(name: string, scheduler: SchedulerName, createdAt = new Date()): Deck {
    const { id } = this.one<{ id: number }>(
      'INSERT INTO decks (name, scheduler, created_at) VALUES (?, ?, ?) RETURNING id',
      name,
      scheduler,
      createdAt.toISOString(),
    )!;
    return { id, name, scheduler, createdAt };
  }

  findDeck(name: string): Deck | undefined {
    const row = this.one<DeckRow>('SELECT * FROM decks WHERE name = ?', name);
    return row ? toDeck(row) : undefined;
  }

  listDecks(now = new Date()): DeckSummary[] {
    const rows = this.many<DeckRow & { card_count: number; due_count: number }>(
      `SELECT decks.*,
              COUNT(cards.id) AS card_count,
              COUNT(CASE WHEN cards.due_at <= ? THEN 1 END) AS due_count
       FROM decks LEFT JOIN cards ON cards.deck_id = decks.id
       GROUP BY decks.id
       ORDER BY decks.name`,
      now.toISOString(),
    );

    return rows.map((row) => ({
      ...toDeck(row),
      cardCount: row.card_count,
      dueCount: row.due_count,
    }));
  }

  getSetting(key: string): string | undefined {
    return this.one<{ value: string }>('SELECT value FROM settings WHERE key = ?', key)?.value;
  }

  setSetting(key: string, value: string): void {
    this.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value);
  }

  // ── Cards ────────────────────────────────────────────────────────────────

  addCard(deckId: number, fields: WordFields, schedule: Schedule, createdAt = new Date()): Card {
    const { id } = this.one<{ id: number }>(
      `INSERT INTO cards (deck_id, word, translation, example, pronunciation, created_at, due_at, interval_days, memory)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      deckId,
      fields.word,
      fields.translation,
      fields.example,
      fields.pronunciation,
      createdAt.toISOString(),
      schedule.dueAt.toISOString(),
      schedule.intervalDays,
      JSON.stringify(schedule.memory),
    )!;
    return { id, deckId, ...fields, createdAt, schedule };
  }

  findCard(deckId: number, word: string): Card | undefined {
    const row = this.one<CardRow>('SELECT * FROM cards WHERE deck_id = ? AND word = ?', deckId, word);
    return row ? toCard(row) : undefined;
  }

  hasWord(deckId: number, word: string): boolean {
    return this.one('SELECT 1 FROM cards WHERE deck_id = ? AND word = ?', deckId, word) !== undefined;
  }

  listCards(deckId: number): Card[] {
    return this.many<CardRow>('SELECT * FROM cards WHERE deck_id = ? ORDER BY due_at', deckId).map(toCard);
  }

  /** Cards due at `now`, most overdue first. */
  dueCards(deckId: number, now: Date, limit = Number.MAX_SAFE_INTEGER): Card[] {
    return this.many<CardRow>(
      'SELECT * FROM cards WHERE deck_id = ? AND due_at <= ? ORDER BY due_at LIMIT ?',
      deckId,
      now.toISOString(),
      limit,
    ).map(toCard);
  }

  /** Changes what the card says, keeping its schedule and history. */
  updateWordFields(cardId: number, fields: WordFields): void {
    this.run(
      'UPDATE cards SET word = ?, translation = ?, example = ?, pronunciation = ? WHERE id = ?',
      fields.word, fields.translation, fields.example, fields.pronunciation,
      cardId,
    );
  }

  deleteCard(cardId: number): void {
    this.run('DELETE FROM cards WHERE id = ?', cardId);
  }

  /** When the next word in the deck falls due, or undefined for an empty deck. */
  nextDueAt(deckId: number): Date | undefined {
    const row = this.one<{ due_at: string }>('SELECT MIN(due_at) AS due_at FROM cards WHERE deck_id = ?', deckId);
    return row?.due_at ? new Date(row.due_at) : undefined;
  }

  // ── Reviews ──────────────────────────────────────────────────────────────

  /** Saves the grade and the card's new schedule together. */
  recordReview(cardId: number, grade: Grade, schedule: Schedule, reviewedAt: Date): void {
    this.transaction(() => {
      this.updateSchedule(cardId, schedule);
      this.insertReview(cardId, { grade, reviewedAt, intervalDays: schedule.intervalDays });
    });
  }

  updateSchedule(cardId: number, schedule: Schedule): void {
    this.run(
      'UPDATE cards SET due_at = ?, interval_days = ?, memory = ? WHERE id = ?',
      schedule.dueAt.toISOString(),
      schedule.intervalDays,
      JSON.stringify(schedule.memory),
      cardId,
    );
  }

  insertReview(cardId: number, review: Review): void {
    this.run(
      'INSERT INTO reviews (card_id, grade, reviewed_at, interval_days) VALUES (?, ?, ?, ?)',
      cardId,
      review.grade,
      review.reviewedAt.toISOString(),
      review.intervalDays,
    );
  }

  listReviews(cardId: number): Review[] {
    const rows = this.many<{ grade: Grade; reviewed_at: string; interval_days: number }>(
      'SELECT grade, reviewed_at, interval_days FROM reviews WHERE card_id = ? ORDER BY reviewed_at',
      cardId,
    );
    return rows.map((row) => ({
      grade: row.grade,
      reviewedAt: new Date(row.reviewed_at),
      intervalDays: row.interval_days,
    }));
  }

  // ── Statistics ───────────────────────────────────────────────────────────

  deckStats(deckId: number, now: Date): DeckStats {
    const startOfToday = startOfLocalDay(now);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const cards = this.one<{ card_count: number; due_now: number; never_reviewed: number }>(
      `SELECT COUNT(*) AS card_count,
                COUNT(CASE WHEN due_at <= ? THEN 1 END) AS due_now,
                COUNT(CASE WHEN NOT EXISTS (SELECT 1 FROM reviews WHERE reviews.card_id = cards.id) THEN 1 END) AS never_reviewed
         FROM cards WHERE deck_id = ?`,
      now.toISOString(),
      deckId,
    )!;

    const reviews = this.one<{ today: number; recent: number; recalled: number }>(
      `SELECT COUNT(CASE WHEN reviewed_at >= ? THEN 1 END) AS today,
                COUNT(*) AS recent,
                COUNT(CASE WHEN grade >= 3 THEN 1 END) AS recalled
         FROM reviews JOIN cards ON cards.id = reviews.card_id
         WHERE cards.deck_id = ? AND reviewed_at >= ?`,
      startOfToday.toISOString(),
      deckId,
      monthAgo.toISOString(),
    )!;

    return {
      cardCount: cards.card_count,
      dueNow: cards.due_now,
      neverReviewed: cards.never_reviewed,
      reviewedToday: reviews.today,
      recentRecallRate: reviews.recent === 0 ? null : reviews.recalled / reviews.recent,
      dueNextWeek: this.dueForecast(deckId, now, 7).map((day) => day.count),
    };
  }

  /**
   * How many words fall due on each of the next `days` days, counted by local
   * calendar day. Only reviews already scheduled are counted: words you review
   * meanwhile will add their own later reviews.
   */
  dueForecast(deckId: number, now: Date, days: number): DayForecast[] {
    const today = startOfLocalDay(now);
    const forecast = Array.from({ length: days }, (_, day) => ({ date: startOfLocalDay(now, day), count: 0 }));

    const rows = this.many<{ due_at: string }>(
      'SELECT due_at FROM cards WHERE deck_id = ? AND due_at < ?',
      deckId,
      startOfLocalDay(now, days).toISOString(),
    );
    for (const { due_at } of rows) {
      const day = Math.max(0, calendarDaysBetween(today, new Date(due_at)));
      forecast[day]!.count++;
    }
    return forecast;
  }
}

// ── Schema ───────────────────────────────────────────────────────────────

/** Each entry upgrades the schema by one version; never edit an entry once released. */
const MIGRATIONS = [
  `CREATE TABLE decks (
     id         INTEGER PRIMARY KEY,
     name       TEXT NOT NULL UNIQUE,
     scheduler  TEXT NOT NULL,
     created_at TEXT NOT NULL
   );
   CREATE TABLE cards (
     id            INTEGER PRIMARY KEY,
     deck_id       INTEGER NOT NULL REFERENCES decks (id) ON DELETE CASCADE,
     word          TEXT NOT NULL,
     translation   TEXT NOT NULL,
     example       TEXT NOT NULL DEFAULT '',
     created_at    TEXT NOT NULL,
     due_at        TEXT NOT NULL,
     interval_days REAL NOT NULL,
     memory        TEXT NOT NULL,
     UNIQUE (deck_id, word)
   );
   CREATE INDEX cards_by_due_date ON cards (deck_id, due_at);
   CREATE TABLE reviews (
     id            INTEGER PRIMARY KEY,
     card_id       INTEGER NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
     grade         INTEGER NOT NULL CHECK (grade BETWEEN 0 AND 5),
     reviewed_at   TEXT NOT NULL,
     interval_days REAL NOT NULL
   );
   CREATE INDEX reviews_by_card ON reviews (card_id, reviewed_at);
   CREATE TABLE settings (
     key   TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
  `ALTER TABLE cards ADD COLUMN pronunciation TEXT NOT NULL DEFAULT '';`,
];

function migrate(db: SqlDatabase): void {
  const current = Number(db.get('PRAGMA user_version')?.user_version ?? 0);
  MIGRATIONS.slice(current).forEach((sql, index) => {
    db.exec('BEGIN');
    db.exec(sql);
    db.exec(`PRAGMA user_version = ${current + index + 1}`);
    db.exec('COMMIT');
  });
}

// ── Row mapping ──────────────────────────────────────────────────────────

interface DeckRow {
  id: number;
  name: string;
  scheduler: SchedulerName;
  created_at: string;
}

interface CardRow {
  id: number;
  deck_id: number;
  word: string;
  translation: string;
  example: string;
  pronunciation: string;
  created_at: string;
  due_at: string;
  interval_days: number;
  memory: string;
}

function toDeck(row: DeckRow): Deck {
  return { id: row.id, name: row.name, scheduler: row.scheduler, createdAt: new Date(row.created_at) };
}

function toCard(row: CardRow): Card {
  return {
    id: row.id,
    deckId: row.deck_id,
    word: row.word,
    translation: row.translation,
    example: row.example,
    pronunciation: row.pronunciation,
    createdAt: new Date(row.created_at),
    schedule: {
      dueAt: new Date(row.due_at),
      intervalDays: row.interval_days,
      memory: JSON.parse(row.memory) as Json,
    },
  };
}

function startOfLocalDay(date: Date, plusDays = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + plusDays);
}

/** Whole calendar days from `from` to `to`; rounding absorbs daylight-saving hour shifts. */
function calendarDaysBetween(from: Date, to: Date): number {
  return Math.round((startOfLocalDay(to).getTime() - startOfLocalDay(from).getTime()) / 86_400_000);
}
