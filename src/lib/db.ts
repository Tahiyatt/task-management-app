import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DATABASE_URL ?? path.join(process.cwd(), 'data', 'taskflow.db');

// Singleton — Next.js can re-import this module in dev; we only want one connection
declare global {
  // eslint-disable-next-line no-var
  var __db: Database.Database | undefined;
}

function createDb(): Database.Database {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export const db: Database.Database =
  process.env.NODE_ENV === 'production'
    ? createDb()
    : (global.__db ??= createDb());