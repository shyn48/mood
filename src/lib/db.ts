import Database from 'better-sqlite3';
import { getDbPath } from './config.js';
import type { Entry } from './types.js';

let _db: Database.Database | null = null;

export function getDb(dbPath?: string): Database.Database {
  if (_db) return _db;

  const path = dbPath ?? getDbPath();
  _db = new Database(path);
  _db.pragma('journal_mode = WAL');

  _db.exec(`
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      tags TEXT,
      mood_score REAL,
      analyzed_at TEXT
    )
  `);

  return _db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

export function insertEntry(text: string): Entry {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO entries (text) VALUES (?) RETURNING *'
  );
  const row = stmt.get(text) as any;
  return deserializeEntry(row);
}

export function getUnanalyzedEntries(): Entry[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM entries WHERE analyzed_at IS NULL ORDER BY created_at ASC')
    .all() as any[];
  return rows.map(deserializeEntry);
}

export function updateEntryAnalysis(
  id: number,
  tags: string[],
  moodScore: number
): void {
  const db = getDb();
  db.prepare(
    `UPDATE entries SET tags = ?, mood_score = ?, analyzed_at = datetime('now') WHERE id = ?`
  ).run(JSON.stringify(tags), moodScore, id);
}

export function getEntries(opts: { limit?: number; offset?: number; analyzed?: boolean } = {}): Entry[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: any[] = [];

  if (opts.analyzed === true) {
    conditions.push('analyzed_at IS NOT NULL');
  } else if (opts.analyzed === false) {
    conditions.push('analyzed_at IS NULL');
  }

  let sql = 'SELECT * FROM entries';
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY created_at DESC';

  if (opts.limit) {
    sql += ' LIMIT ?';
    params.push(opts.limit);
  }
  if (opts.offset) {
    sql += ' OFFSET ?';
    params.push(opts.offset);
  }

  const rows = db.prepare(sql).all(...params) as any[];
  return rows.map(deserializeEntry);
}

export function getAnalyzedEntries(): Entry[] {
  return getEntries({ analyzed: true });
}

function deserializeEntry(row: any): Entry {
  return {
    id: row.id,
    text: row.text,
    created_at: row.created_at,
    tags: row.tags ? JSON.parse(row.tags) : null,
    mood_score: row.mood_score,
    analyzed_at: row.analyzed_at,
  };
}
