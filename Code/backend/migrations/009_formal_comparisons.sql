CREATE TABLE formal_comparisons (
    id TEXT PRIMARY KEY,
    left_revision_id TEXT NOT NULL REFERENCES rule_revisions (id),
    right_revision_id TEXT NOT NULL REFERENCES rule_revisions (id),
    evidence TEXT NOT NULL
);

PRAGMA user_version = 9;
