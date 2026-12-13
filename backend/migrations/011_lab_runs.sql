CREATE TABLE lab_runs (
    run_id TEXT PRIMARY KEY NOT NULL,
    imported_at TEXT NOT NULL,
    summary TEXT NOT NULL CHECK (json_valid(summary)),
    report_sha256 TEXT NOT NULL,
    report BLOB NOT NULL CHECK (length(report) BETWEEN 1 AND 262144),
    evtx_sha256 TEXT,
    evtx BLOB,
    CHECK ((evtx IS NULL AND evtx_sha256 IS NULL) OR
           (evtx IS NOT NULL AND evtx_sha256 IS NOT NULL AND length(evtx) BETWEEN 1 AND 67108864))
);

CREATE INDEX lab_runs_by_import ON lab_runs (imported_at DESC, run_id DESC);

PRAGMA user_version = 11;
