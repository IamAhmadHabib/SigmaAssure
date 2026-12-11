ALTER TABLE rules RENAME TO legacy_rule_imports;

CREATE TABLE rules (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    import_filename TEXT,
    import_sha256 TEXT,
    CHECK ((import_filename IS NULL) = (import_sha256 IS NULL)),
    UNIQUE (import_filename, import_sha256)
);

CREATE TABLE rule_revisions (
    id TEXT PRIMARY KEY,
    rule_id TEXT NOT NULL REFERENCES rules (id),
    number INTEGER NOT NULL CHECK (number > 0),
    filename TEXT NOT NULL,
    yaml TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    title TEXT,
    status TEXT NOT NULL CHECK (status IN ('eligible', 'excluded', 'invalid')),
    validation TEXT NOT NULL,
    UNIQUE (rule_id, number)
);

INSERT INTO rules (id, created_at, import_filename, import_sha256)
SELECT id, imported_at, filename, sha256 FROM legacy_rule_imports;

INSERT INTO rule_revisions (id, rule_id, number, filename, yaml, sha256, saved_at, title, status, validation)
SELECT id, id, 1, filename, yaml, sha256, imported_at, title, status, validation FROM legacy_rule_imports;

DROP TABLE legacy_rule_imports;
PRAGMA user_version = 2;
