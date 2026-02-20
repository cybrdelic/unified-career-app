import Database from 'better-sqlite3';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = dirname(SRC_DIR);
const DATA_DIR = join(APP_ROOT, 'data');
const DB_PATH = join(DATA_DIR, 'unified-career.db');
const SCHEMA_PATH = join(SRC_DIR, 'schema.sql');

export function getDb() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export function initDb() {
  const db = getDb();
  const schema = readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  
  // Migration: Add viewed_at column if it doesn't exist
  try {
    const tableInfo = db.prepare("PRAGMA table_info(jobs)").all();
    const hasViewedAt = tableInfo.some(col => col.name === 'viewed_at');
    if (!hasViewedAt) {
      db.exec('ALTER TABLE jobs ADD COLUMN viewed_at TEXT');
      console.log('✓ Migration: Added viewed_at column to jobs table');
    }
  } catch (error) {
    console.error('Migration warning:', error.message);
  }
  
  return db;
}

export { DB_PATH };
