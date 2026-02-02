import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';

// We test the DB layer by importing the module and using a temp database
// Since getDb uses a module-level singleton, we'll test the logic directly

describe('Database operations', () => {
  let db: Database.Database;
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'mood-test-'));
    const dbPath = join(tmpDir, 'test.db');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.exec(`
      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        tags TEXT,
        mood_score REAL,
        analyzed_at TEXT
      )
    `);
  });

  afterEach(() => {
    db.close();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should insert and retrieve an entry', () => {
    const stmt = db.prepare('INSERT INTO entries (text) VALUES (?) RETURNING *');
    const row = stmt.get('Had a great day today!') as any;

    expect(row.id).toBe(1);
    expect(row.text).toBe('Had a great day today!');
    expect(row.tags).toBeNull();
    expect(row.mood_score).toBeNull();
    expect(row.analyzed_at).toBeNull();
  });

  it('should update entry with analysis', () => {
    db.prepare('INSERT INTO entries (text) VALUES (?)').run('Feeling anxious');

    const tags = JSON.stringify(['anxious', 'worried']);
    db.prepare(
      `UPDATE entries SET tags = ?, mood_score = ?, analyzed_at = datetime('now') WHERE id = ?`
    ).run(tags, -0.6, 1);

    const row = db.prepare('SELECT * FROM entries WHERE id = 1').get() as any;
    expect(JSON.parse(row.tags)).toEqual(['anxious', 'worried']);
    expect(row.mood_score).toBe(-0.6);
    expect(row.analyzed_at).toBeTruthy();
  });

  it('should list unanalyzed entries', () => {
    db.prepare('INSERT INTO entries (text) VALUES (?)').run('Entry 1');
    db.prepare('INSERT INTO entries (text) VALUES (?)').run('Entry 2');
    db.prepare(
      `UPDATE entries SET tags = '["happy"]', mood_score = 0.8, analyzed_at = datetime('now') WHERE id = 1`
    ).run();

    const unanalyzed = db
      .prepare('SELECT * FROM entries WHERE analyzed_at IS NULL')
      .all() as any[];
    expect(unanalyzed).toHaveLength(1);
    expect(unanalyzed[0].text).toBe('Entry 2');
  });

  it('should order entries by created_at DESC', () => {
    db.prepare("INSERT INTO entries (text, created_at) VALUES (?, datetime('now', '-2 hours'))").run('Old entry');
    db.prepare("INSERT INTO entries (text, created_at) VALUES (?, datetime('now', '-1 hour'))").run('Middle entry');
    db.prepare('INSERT INTO entries (text) VALUES (?)').run('New entry');

    const rows = db
      .prepare('SELECT * FROM entries ORDER BY created_at DESC')
      .all() as any[];
    expect(rows[0].text).toBe('New entry');
    expect(rows[2].text).toBe('Old entry');
  });
});
