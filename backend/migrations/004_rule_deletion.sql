ALTER TABLE rules ADD COLUMN deleted_at TEXT;

PRAGMA user_version = 4;
