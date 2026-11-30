import { DatabaseSync } from 'node:sqlite'
import { requireCondition } from '../contracts.mjs'

export function openFileJournal(path) {
  const database = new DatabaseSync(path)
  database.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS manual_entries (
      game_key TEXT NOT NULL,
      revision INTEGER NOT NULL,
      entry TEXT NOT NULL,
      PRIMARY KEY (game_key, revision)
    );
  `)
  const entries = database.prepare('SELECT entry FROM manual_entries WHERE game_key = ? ORDER BY revision')
  const append = database.prepare(`
    INSERT INTO manual_entries (game_key, revision, entry)
    SELECT ?, ?, ?
    WHERE (SELECT count(*) FROM manual_entries WHERE game_key = ?) = ?
  `)
  return {
    read(key) { return entries.all(key).map(row => JSON.parse(row.entry)) },
    append(key, expectedRevision, entry) {
      requireCondition(append.run(key, expectedRevision + 1, JSON.stringify(entry), key, expectedRevision).changes === 1,
        'STALE_MANUAL_ENTRY_REVISION')
    },
    close() { database.close() },
  }
}
