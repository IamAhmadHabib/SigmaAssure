BEGIN IMMEDIATE;

CREATE TABLE IF NOT EXISTS rules (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    yaml TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    imported_at TEXT NOT NULL,
    title TEXT,
    status TEXT NOT NULL CHECK (status IN ('eligible', 'excluded', 'invalid')),
    validation TEXT NOT NULL,
    UNIQUE (filename, sha256)
);

CREATE INDEX IF NOT EXISTS rules_imported_at ON rules (imported_at DESC, id DESC);
PRAGMA user_version = 1;

COMMIT;
