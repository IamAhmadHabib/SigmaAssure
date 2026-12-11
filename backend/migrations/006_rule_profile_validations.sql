CREATE TABLE rule_profile_validations (
    revision_id TEXT NOT NULL REFERENCES rule_revisions (id),
    profile_version TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('eligible', 'excluded', 'invalid')),
    validation TEXT NOT NULL,
    PRIMARY KEY (revision_id, profile_version)
);

PRAGMA user_version = 6;
