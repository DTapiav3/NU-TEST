import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const hash = (token) => createHash('sha256').update(token).digest('hex');

/** Perfiles en SQLite. El token de acceso se guarda sólo como hash. */
export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, data TEXT NOT NULL)');
  const byToken = db.prepare('SELECT data FROM players WHERE token = ?');
  const byId = db.prepare('SELECT data FROM players WHERE id = ?');
  const put = db.prepare('INSERT INTO players (id, token, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data');
  const parse = (row) => (row ? JSON.parse(row.data) : null);
  return {
    load: (token) => parse(byToken.get(hash(token))),
    byId: (id) => parse(byId.get(id)),
    save: (token, data) => { put.run(data.id, hash(token), JSON.stringify(data)); },
    close: () => db.close(),
  };
}
