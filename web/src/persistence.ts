import initSqlJs, { type Database } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { Store } from '../../src/store.ts';
import { sqlJsDatabase } from './sqljs-database.ts';

/**
 * The web app keeps the whole SQLite file in the browser's IndexedDB and
 * writes it back shortly after every change. Data never leaves the device;
 * moving it between devices is done with export and import.
 */

const DB_NAME = 'recall';
const OBJECT_STORE = 'files';
const FILE_KEY = 'recall.db';
const SAVE_DELAY_MS = 300;

export async function openBrowserStore(): Promise<Store> {
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const saved = await readFile();
  const db = new SQL.Database(saved);
  void navigator.storage?.persist?.(); // ask the browser not to evict our data

  const save = debounce(() => void writeFile(exportKeepingPragmas(db)), SAVE_DELAY_MS);
  window.addEventListener('pagehide', () => save.flush());
  return new Store(sqlJsDatabase(db, save));
}

/** sql.js reopens the database on export, which resets pragmas such as foreign_keys. */
function exportKeepingPragmas(db: Database): Uint8Array {
  const bytes = db.export();
  db.exec('PRAGMA foreign_keys = ON');
  return bytes;
}

function debounce(work: () => void, delayMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    timer = undefined;
    work();
  };
  return Object.assign(
    () => {
      clearTimeout(timer);
      timer = setTimeout(run, delayMs);
    },
    {
      flush() {
        if (timer !== undefined) {
          clearTimeout(timer);
          run();
        }
      },
    },
  );
}

// ── IndexedDB ───────────────────────────────────────────────────────────────

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(OBJECT_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readFile(): Promise<Uint8Array | undefined> {
  const idb = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const request = idb.transaction(OBJECT_STORE).objectStore(OBJECT_STORE).get(FILE_KEY);
    request.onsuccess = () => resolve(request.result as Uint8Array | undefined);
    request.onerror = () => reject(request.error);
  });
}

async function writeFile(bytes: Uint8Array): Promise<void> {
  const idb = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const transaction = idb.transaction(OBJECT_STORE, 'readwrite');
    transaction.objectStore(OBJECT_STORE).put(bytes, FILE_KEY);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
