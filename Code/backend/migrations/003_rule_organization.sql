ALTER TABLE rules ADD COLUMN starred INTEGER NOT NULL DEFAULT 0 CHECK (starred IN (0, 1));

ALTER TABLE rules ADD COLUMN source_revision_id TEXT REFERENCES rule_revisions (id);

PRAGMA user_version = 3;
