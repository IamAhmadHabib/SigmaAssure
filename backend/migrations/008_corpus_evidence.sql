CREATE TABLE verified_corpus_sources (
    revision_id TEXT NOT NULL,
    path TEXT NOT NULL,
    reported_commit TEXT NOT NULL,
    manifest_sha256 TEXT NOT NULL,
    verified_at TEXT NOT NULL,
    PRIMARY KEY (revision_id, path, reported_commit),
    FOREIGN KEY (revision_id, path, reported_commit)
        REFERENCES corpus_sources (revision_id, path, reported_commit)
);

CREATE TABLE matcher_assessments (
    revision_id TEXT NOT NULL REFERENCES rule_revisions (id),
    matcher_fingerprint TEXT NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (revision_id, matcher_fingerprint)
);

PRAGMA user_version = 8;
