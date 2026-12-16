CREATE TABLE detection_inputs (
    sha256 TEXT PRIMARY KEY,
    content BLOB NOT NULL CHECK (length(content) BETWEEN 1 AND 1048576),
    event_count INTEGER NOT NULL CHECK (event_count BETWEEN 1 AND 1000)
);

CREATE TABLE detection_runs (
    id TEXT PRIMARY KEY,
    input_sha256 TEXT NOT NULL REFERENCES detection_inputs (sha256),
    filename TEXT NOT NULL,
    contract TEXT NOT NULL,
    matcher TEXT NOT NULL CHECK (json_valid(matcher)),
    state TEXT NOT NULL CHECK (state IN ('running', 'finished', 'interrupted')),
    created_at TEXT NOT NULL,
    finished_at TEXT,
    expires_at TEXT,
    CHECK (
        (state = 'running' AND finished_at IS NULL AND expires_at IS NOT NULL)
        OR (state <> 'running' AND finished_at IS NOT NULL AND expires_at IS NULL)
    )
);

CREATE INDEX detection_runs_by_date ON detection_runs (created_at DESC, id DESC);
CREATE INDEX detection_runs_by_lease ON detection_runs (expires_at) WHERE state = 'running';

CREATE TABLE detection_run_revisions (
    run_id TEXT NOT NULL REFERENCES detection_runs (id),
    role TEXT NOT NULL CHECK (role IN ('baseline', 'candidate')),
    revision_id TEXT NOT NULL REFERENCES rule_revisions (id),
    source TEXT NOT NULL CHECK (json_valid(source)),
    result TEXT CHECK (result IS NULL OR json_valid(result)),
    PRIMARY KEY (run_id, role),
    UNIQUE (run_id, revision_id)
);

PRAGMA user_version = 10;
