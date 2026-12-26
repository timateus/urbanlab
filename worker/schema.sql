CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, ok, hidden
  district TEXT NOT NULL,
  kind TEXT NOT NULL,
  mime TEXT NOT NULL,
  key TEXT NOT NULL,
  thumb TEXT,
  size INTEGER NOT NULL,
  title TEXT NOT NULL,
  story TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  taken_at TEXT,
  created_at INTEGER NOT NULL,
  upload_id TEXT
);
CREATE INDEX IF NOT EXISTS items_status ON items (status, created_at);
