CREATE TABLE corpus_sources (
    revision_id TEXT NOT NULL REFERENCES rule_revisions (id),
    path TEXT NOT NULL,
    reported_commit TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    metadata TEXT NOT NULL,
    PRIMARY KEY (revision_id, path, reported_commit)
);

PRAGMA user_version = 5;
