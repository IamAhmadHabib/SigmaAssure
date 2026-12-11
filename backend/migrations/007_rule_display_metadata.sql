CREATE TABLE rule_display_metadata (
    revision_id TEXT PRIMARY KEY REFERENCES rule_revisions(id),
    data TEXT NOT NULL
);

PRAGMA user_version = 7;
