import hashlib
import sqlite3
from contextlib import closing
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Literal, NamedTuple
from uuid import uuid4

from .models import (
    PROFILE_VERSION, CorpusMetadata, CorpusOutcome, CorpusSource, CorpusSourcePage, Counts, LibraryDeletionSnapshot, NewRuleInput,
    MatcherAssessment, MatcherSummary, Outcome, RevisionIdentity, RevisionInput, RevisionPage, RevisionSummary,
    RuleActivityDay, RuleDerivation, RuleDetail, RuleDisplayMetadata, RuleFacets, RuleFilters, RuleInput,
    RuleLevel, RuleOrigin, RulePage, RuleSort, RuleSummary, RuleWrite, Validation,
)
from .rule_metadata import display_from_corpus, display_from_source
from .validation import validate_rule

MIGRATION_DIR = Path(__file__).with_name("migrations")
MIGRATIONS = (
    "001_initial.sql", "002_rule_revisions.sql", "003_rule_organization.sql",
    "004_rule_deletion.sql", "005_corpus_sources.sql", "006_rule_profile_validations.sql",
    "007_rule_display_metadata.sql", "008_corpus_evidence.sql", "009_formal_comparisons.sql",
    "010_detection_runs.sql", "011_lab_runs.sql",
)
CorpusCandidate = tuple[str, RuleInput, Validation, CorpusMetadata]


class RevisionSource(NamedTuple):
    revision_id: str
    yaml: str
    sha256: str
    validation: Validation
    rule_id: str
    number: int
    filename: str


PROFILE_STATUS = "coalesce(profile.status, rev.status)"
SEVERITY = "json_extract(rev.validation, '$.level')"
PLATFORM = "json_extract(display.data, '$.platform')"
SIGMA_STATUS = "json_extract(display.data, '$.sigma_status')"
HIGH_SEVERITY = f"{SEVERITY} IN ('high', 'critical')"
SUMMARY_COLUMNS = """
    root.id, root.created_at, root.import_filename, root.starred, root.source_revision_id, root.deleted_at,
    rev.id AS revision_id, rev.number, rev.filename, rev.sha256, rev.saved_at,
    rev.validation AS saved_validation, coalesce(profile.validation, rev.validation) AS validation,
    display.data AS display_metadata
"""
SORT_COLUMNS = {
    RuleSort.UPDATED: "rev.saved_at DESC, root.id DESC",
    RuleSort.OLDEST: "rev.saved_at ASC, root.id ASC",
    RuleSort.TITLE: "coalesce(rev.title, rev.filename) COLLATE NOCASE ASC, root.id ASC",
    RuleSort.TITLE_DESC: "coalesce(rev.title, rev.filename) COLLATE NOCASE DESC, root.id DESC",
    RuleSort.REVISIONS: "rev.number DESC, rev.saved_at DESC, root.id DESC",
}
LATEST_REVISIONS = """
    FROM rules AS root
    JOIN rule_revisions AS rev ON rev.rule_id = root.id
      AND rev.number = (SELECT max(number) FROM rule_revisions WHERE rule_id = root.id)
"""
PROFILE_JOIN = f"""
    LEFT JOIN rule_profile_validations AS profile
      ON profile.revision_id = rev.id AND profile.profile_version = '{PROFILE_VERSION}'
"""
DISPLAY_JOIN = " LEFT JOIN rule_display_metadata AS display ON display.revision_id = rev.id "
CURRENT_REVISIONS = LATEST_REVISIONS + PROFILE_JOIN + DISPLAY_JOIN


class RuleNotFound(LookupError):
    pass


class RevisionConflict(ValueError):
    pass


class RuleStore:
    def __init__(self, path: Path):
        self.path = path

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    def initialize(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as connection, connection:
            # Lock before reading the version so two startup processes cannot apply the same migration.
            connection.execute("BEGIN IMMEDIATE")
            version = connection.execute("PRAGMA user_version").fetchone()[0]
            if not 0 <= version <= len(MIGRATIONS):
                raise RuntimeError(f"Unsupported rule database schema version {version}.")
            for migration in MIGRATIONS[version:]:
                apply_migration(connection, MIGRATION_DIR / migration)
            populate_current_profile(connection)
            if version < 7:
                populate_display_metadata(connection)

    def import_rule(self, payload: RuleInput, validation: Validation) -> RuleWrite:
        digest = source_hash(payload)
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            rule_id, disposition = attach_import(connection, payload, validation, digest)
            return RuleWrite(
                created=disposition == "imported", restored=disposition == "restored",
                rule=require_current(connection, rule_id),
            )

    def import_corpus(
        self, candidates: list[CorpusCandidate], commit: str | None, manifest_sha256: str | None = None,
    ) -> list[CorpusOutcome]:
        outcomes = []
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            recorded_at = now()
            for path, payload, validation, metadata in candidates:
                digest = source_hash(payload)
                rule_id, disposition = attach_import(connection, payload, validation, digest, display_from_corpus(metadata))
                revision_id = connection.execute(
                    "SELECT id FROM rule_revisions WHERE rule_id = ? AND number = 1", (rule_id,),
                ).fetchone()["id"]
                connection.execute(
                    """
                    INSERT INTO corpus_sources (revision_id, path, reported_commit, recorded_at, metadata)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(revision_id, path, reported_commit) DO NOTHING
                    """,
                    (revision_id, path, commit or "", recorded_at, metadata.model_dump_json()),
                )
                if manifest_sha256:
                    connection.execute(
                        """
                        INSERT INTO verified_corpus_sources
                            (revision_id, path, reported_commit, manifest_sha256, verified_at)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT (revision_id, path, reported_commit) DO NOTHING
                        """,
                        (revision_id, path, commit, manifest_sha256, recorded_at),
                    )
                outcomes.append(CorpusOutcome(
                    path=path, status=validation.status, title=validation.title, diagnostics=validation.diagnostics,
                    metadata=metadata, sha256=digest, rule_id=rule_id, revision_id=revision_id, disposition=disposition,
                    verified_manifest_sha256=manifest_sha256,
                ))
        return outcomes

    def create_rule(
        self, payload: NewRuleInput, validation: Validation, source_revision_id: str | None = None,
    ) -> RuleWrite:
        digest = source_hash(payload)
        rule_id = str(payload.request_id or uuid4())
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            existing = current_row(connection, rule_id)
            if existing is not None:
                if existing["import_filename"] is not None:
                    raise RevisionConflict("This request identifier already belongs to an imported rule.")
                original = saved_revision(connection, rule_id, 1)
                if (original.filename != payload.filename or original.sha256 != digest
                        or existing["source_revision_id"] != source_revision_id):
                    raise RevisionConflict("This request identifier was already used for different content.")
                return RuleWrite(created=False, rule=detail(connection, existing))

            if source_revision_id is not None:
                source = connection.execute(
                    """SELECT rules.deleted_at FROM rule_revisions
                       JOIN rules ON rules.id = rule_revisions.rule_id
                       WHERE rule_revisions.id = ?""",
                    (source_revision_id,),
                ).fetchone()
                if source is None:
                    raise RuleNotFound("That source revision was not found.")
                if source["deleted_at"] is not None:
                    raise RevisionConflict("The source rule was deleted.")

            created_at = now()
            connection.execute(
                "INSERT INTO rules (id, created_at, source_revision_id) VALUES (?, ?, ?)",
                (rule_id, created_at, source_revision_id),
            )
            insert_revision(connection, rule_id, 1, payload, validation, digest, created_at)
            return RuleWrite(created=True, rule=require_current(connection, rule_id))

    def edit_rule(self, rule_id: str, payload: RevisionInput, validation: Validation) -> RuleWrite:
        digest = source_hash(payload)
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            current = require_current(connection, rule_id)
            if current.deleted_at is not None:
                raise RevisionConflict("This rule was deleted.")
            repeats_current = current.filename == payload.filename and current.sha256 == digest
            if current.revision.id != str(payload.base_revision_id):
                # Accept a retry of the exact save that advanced the current revision.
                previous = connection.execute(
                    "SELECT id FROM rule_revisions WHERE rule_id = ? AND number = ?",
                    (rule_id, current.revision.number - 1),
                ).fetchone() if repeats_current else None
                if previous is None or previous["id"] != str(payload.base_revision_id):
                    raise RevisionConflict("A newer revision is saved. Reopen the latest revision to keep editing.")
            if repeats_current:
                return RuleWrite(created=False, rule=current)

            insert_revision(connection, rule_id, current.revision.number + 1, payload, validation, digest, now())
            return RuleWrite(created=True, rule=require_current(connection, rule_id))

    def lookup(self, rule_id: str) -> RuleDetail:
        with closing(self.connect()) as connection:
            return require_current(connection, rule_id)

    def set_star(self, rule_id: str, starred: bool) -> None:
        with closing(self.connect()) as connection, connection:
            updated = connection.execute(
                "UPDATE rules SET starred = ? WHERE id = ? AND deleted_at IS NULL", (starred, rule_id),
            )
            if not updated.rowcount:
                require_current(connection, rule_id)
                raise RevisionConflict("This rule was deleted.")

    def delete_rules(self, base_revisions: dict[str, str]) -> None:
        rule_ids = list(base_revisions)
        placeholders = ", ".join("?" for _ in rule_ids)
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            current = {
                row["id"]: row for row in connection.execute(
                    f"""SELECT root.id, root.deleted_at, rev.id AS revision_id
                        {LATEST_REVISIONS} WHERE root.id IN ({placeholders})""", rule_ids,
                )
            }
            if len(current) != len(rule_ids):
                raise RuleNotFound("A selected rule was not found.")
            for rule_id, base_revision_id in base_revisions.items():
                rule = current[rule_id]
                if rule["deleted_at"] is None and rule["revision_id"] != base_revision_id:
                    raise RevisionConflict("A selected rule has a newer revision. Review it before deleting.")

            deleted_at = now()
            connection.executemany(
                "UPDATE rules SET deleted_at = ?, starred = 0 WHERE id = ? AND deleted_at IS NULL",
                [(deleted_at, rule_id) for rule_id in rule_ids],
            )

    def deletion_snapshot(self) -> LibraryDeletionSnapshot:
        with closing(self.connect()) as connection:
            return active_library_snapshot(connection)

    def delete_all(self, fingerprint: str) -> None:
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            if active_library_snapshot(connection).fingerprint != fingerprint:
                raise RevisionConflict("The active library changed. Select all rules again before deleting.")
            connection.execute(
                "UPDATE rules SET deleted_at = ?, starred = 0 WHERE deleted_at IS NULL", (now(),),
            )

    def revision(self, rule_id: str, number: int) -> RuleDetail:
        with closing(self.connect()) as connection:
            return saved_revision(connection, rule_id, number)

    def corpus_sources(self, rule_id: str, number: int, limit: int, offset: int) -> CorpusSourcePage:
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN")
            revision = saved_revision(connection, rule_id, number)
            total = connection.execute(
                "SELECT COUNT(*) FROM corpus_sources WHERE revision_id = ?", (revision.revision.id,),
            ).fetchone()[0]
            rows = connection.execute(
                """
                SELECT source.path, source.reported_commit, source.recorded_at, source.metadata,
                    proof.manifest_sha256, proof.verified_at
                FROM corpus_sources AS source LEFT JOIN verified_corpus_sources AS proof
                    USING (revision_id, path, reported_commit)
                WHERE source.revision_id = ?
                ORDER BY proof.verified_at IS NOT NULL DESC, source.recorded_at DESC, source.path, source.reported_commit
                LIMIT ? OFFSET ?
                """,
                (revision.revision.id, limit, offset),
            ).fetchall()
        return CorpusSourcePage(total=total, items=[
            CorpusSource(
                path=row["path"], reported_commit=row["reported_commit"] or None, recorded_at=row["recorded_at"],
                metadata=CorpusMetadata.model_validate_json(row["metadata"]),
                verified_manifest_sha256=row["manifest_sha256"], verified_at=row["verified_at"],
            )
            for row in rows
        ])

    def revision_sources_by_id(self, revision_ids: list[str]) -> list[RevisionSource]:
        slots = ", ".join("?" for _ in revision_ids)
        with closing(self.connect()) as connection:
            rows = connection.execute(
                f"""
                SELECT rev.id, rev.yaml, rev.sha256, rev.rule_id, rev.number, rev.filename,
                    coalesce(profile.validation, rev.validation) AS validation
                FROM rule_revisions AS rev {PROFILE_JOIN} WHERE rev.id IN ({slots})
                """,
                revision_ids,
            )
            targets = {row["id"]: RevisionSource(
                row["id"], row["yaml"], row["sha256"], Validation.model_validate_json(row["validation"]),
                row["rule_id"], row["number"], row["filename"],
            ) for row in rows}
        if any(revision_id not in targets for revision_id in revision_ids):
            raise RuleNotFound("A requested rule revision was not found.")
        return [targets[revision_id] for revision_id in revision_ids]

    def matcher_assessments(self, revision_ids: list[str], fingerprint: str) -> dict[str, MatcherAssessment]:
        slots = ", ".join("?" for _ in revision_ids)
        with closing(self.connect()) as connection:
            return {
                row["revision_id"]: MatcherAssessment.model_validate_json(row["data"])
                for row in connection.execute(
                    f"""SELECT revision_id, data FROM matcher_assessments
                        WHERE matcher_fingerprint = ? AND revision_id IN ({slots})""",
                    (fingerprint, *revision_ids),
                )
            }

    def matcher_summary(self, fingerprint: str) -> MatcherSummary:
        with closing(self.connect()) as connection:
            row = connection.execute(f"""
                SELECT
                    count(*) FILTER (WHERE json_extract(assessment.data, '$.state') = 'loaded') AS loaded,
                    count(*) FILTER (WHERE json_extract(assessment.data, '$.state') = 'loaded'
                        AND json_type(assessment.data, '$.adaptation') = 'object') AS adapted,
                    count(*) FILTER (WHERE json_extract(assessment.data, '$.state') = 'skipped') AS skipped,
                    count(*) FILTER (WHERE json_extract(assessment.data, '$.state') = 'error') AS error,
                    count(*) FILTER (WHERE assessment.revision_id IS NULL) AS unchecked
                {LATEST_REVISIONS}
                LEFT JOIN matcher_assessments AS assessment ON assessment.revision_id = rev.id
                    AND assessment.matcher_fingerprint = ?
                WHERE root.deleted_at IS NULL
            """, (fingerprint,)).fetchone()
            return MatcherSummary(**dict(row))

    def record_matcher_assessments(self, results: list[MatcherAssessment]) -> None:
        with closing(self.connect()) as connection, connection:
            connection.executemany(
                """
                INSERT INTO matcher_assessments (revision_id, matcher_fingerprint, data)
                VALUES (?, ?, ?)
                ON CONFLICT (revision_id, matcher_fingerprint) DO UPDATE SET data = excluded.data
                  WHERE json_extract(matcher_assessments.data, '$.state') = 'error'
                """,
                [(result.revision_id, result.profile.fingerprint, result.model_dump_json()) for result in results],
            )

    def record_formal_comparison(
        self, comparison_id: str, left_revision_id: str, right_revision_id: str, evidence: str,
    ) -> None:
        with closing(self.connect()) as connection, connection:
            connection.execute(
                """INSERT INTO formal_comparisons (id, left_revision_id, right_revision_id, evidence)
                   VALUES (?, ?, ?, ?)""",
                (comparison_id, left_revision_id, right_revision_id, evidence),
            )

    def formal_comparison(self, comparison_id: str) -> str:
        with closing(self.connect()) as connection:
            row = connection.execute("SELECT evidence FROM formal_comparisons WHERE id = ?", (comparison_id,)).fetchone()
        if row is None:
            raise RuleNotFound("That rule comparison was not found.")
        return row["evidence"]

    def history(self, rule_id: str, limit: int, offset: int) -> RevisionPage:
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN")
            total = connection.execute(
                "SELECT count(*) FROM rule_revisions WHERE rule_id = ?", (rule_id,)
            ).fetchone()[0]
            if not total:
                raise RuleNotFound("That rule was not found.")
            rows = connection.execute(
                """
                SELECT id, number, filename, sha256, saved_at, status
                FROM rule_revisions WHERE rule_id = ?
                ORDER BY number DESC LIMIT ? OFFSET ?
                """,
                (rule_id, limit, offset),
            ).fetchall()
        return RevisionPage(total=total, items=[RevisionSummary.model_validate(dict(row)) for row in rows])

    def list_rules(self, filters: RuleFilters) -> RulePage:
        conditions = ["root.deleted_at IS NULL"]
        params: list[str | int] = []
        query = filters.q.strip()
        if query:
            conditions.append(
                """(instr(lower(coalesce(rev.title, '')), lower(?)) > 0
                    OR instr(lower(rev.filename), lower(?)) > 0
                    OR instr(coalesce(json_extract(rev.validation, '$.sigma_id'), ''), lower(?)) > 0)"""
            )
            params.extend([query, query, query])
        if filters.status:
            conditions.append(f"{PROFILE_STATUS} = ?")
            params.append(filters.status.value)
        if filters.needs_attention:
            conditions.append(f"{PROFILE_STATUS} IN ('excluded', 'invalid')")
        if filters.origin is not None:
            conditions.append("root.import_filename IS NOT NULL" if filters.origin == RuleOrigin.IMPORTED
                              else "root.import_filename IS NULL")
        if filters.level is not None:
            conditions.append(f"{SEVERITY} = ?")
            params.append(filters.level.value)
        if filters.high_severity:
            conditions.append(HIGH_SEVERITY)
        for field, value in ((PLATFORM, filters.platform), (SIGMA_STATUS, filters.sigma_status)):
            if value and value.strip():
                conditions.append(f"{field} = ?")
                params.append(value.strip().lower())
        if filters.attack_tag and filters.attack_tag.strip():
            conditions.append("EXISTS (SELECT 1 FROM json_each(display.data, '$.attack_tags') WHERE value = ?)")
            params.append(filters.attack_tag.strip().lower())
        if filters.starred:
            conditions.append("root.starred = 1")
        if filters.created_on is not None:
            day = filters.created_on.isoformat()
            conditions.append("substr(root.created_at, 1, 10) = ?")
            params.append(day)
        where = " WHERE " + " AND ".join(conditions)
        today = datetime.now(UTC).date()
        first_day = today - timedelta(days=filters.activity_days - 1)
        days = [first_day + timedelta(days=index) for index in range(filters.activity_days)]
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN")
            totals = {
                state: count for state, count in connection.execute(
                    f"""SELECT {PROFILE_STATUS}, count(*) {CURRENT_REVISIONS}
                        WHERE root.deleted_at IS NULL GROUP BY {PROFILE_STATUS}"""
                )
            }
            activity = {
                row["date"]: RuleActivityDay.model_validate(dict(row))
                for row in connection.execute(
                    f"""
                    SELECT substr(root.created_at, 1, 10) AS date, count(*) AS count,
                        count(*) FILTER (WHERE {PROFILE_STATUS} = 'eligible') AS eligible,
                        count(*) FILTER (WHERE {PROFILE_STATUS} IN ('excluded', 'invalid')) AS needs_attention,
                        count(*) FILTER (WHERE {HIGH_SEVERITY}) AS high_severity
                    {CURRENT_REVISIONS}
                    WHERE root.deleted_at IS NULL AND root.created_at >= ? AND root.created_at < ?
                    GROUP BY date
                    """,
                    (first_day.isoformat(), (today + timedelta(days=1)).isoformat()),
                )
            }
            severity_totals = dict(connection.execute(
                f"SELECT {SEVERITY}, count(*) {CURRENT_REVISIONS} WHERE root.deleted_at IS NULL GROUP BY {SEVERITY}"
            ))
            facets = read_facets(connection)
            matches = connection.execute(f"SELECT count(*) {CURRENT_REVISIONS}{where}", params).fetchone()[0]
            rows = connection.execute(
                f"""
                SELECT {SUMMARY_COLUMNS} {CURRENT_REVISIONS}{where}
                ORDER BY {SORT_COLUMNS[filters.sort]} LIMIT ? OFFSET ?
                """,
                [*params, filters.limit, filters.offset],
            ).fetchall()
        counts = Counts(total=sum(totals.values()), **{value.value: totals.get(value.value, 0) for value in Outcome})
        return RulePage(
            items=[summary(row) for row in rows], counts=counts, matches=matches,
            activity=[activity.get(day.isoformat()) or RuleActivityDay(date=day, count=0) for day in days],
            severities={level: severity_totals.get(level.value, 0) for level in RuleLevel},
            facets=facets,
        )


def apply_migration(connection: sqlite3.Connection, path: Path) -> None:
    pending = ""
    for line in path.read_text(encoding="utf-8").splitlines(keepends=True):
        pending += line
        if sqlite3.complete_statement(pending):
            statement = pending.strip()
            # Migration 001 also supported running as a standalone script.
            if statement not in {"BEGIN IMMEDIATE;", "COMMIT;"}:
                connection.execute(statement)
            pending = ""
    if pending.strip():
        raise RuntimeError(f"Incomplete SQL statement in {path.name}.")


def populate_current_profile(connection: sqlite3.Connection) -> None:
    pending = connection.execute(
        """
        SELECT rev.id, rev.yaml FROM rule_revisions AS rev
        WHERE coalesce(json_extract(rev.validation, '$.profile_version'), '') <> ?
          AND NOT EXISTS (
              SELECT 1 FROM rule_profile_validations AS profile
              WHERE profile.revision_id = rev.id AND profile.profile_version = ?
          )
        """,
        (PROFILE_VERSION, PROFILE_VERSION),
    )
    for revision in pending:
        validation = validate_rule(revision["yaml"])
        connection.execute(
            """
            INSERT INTO rule_profile_validations (revision_id, profile_version, status, validation)
            VALUES (?, ?, ?, ?)
            """,
            (revision["id"], PROFILE_VERSION, validation.status.value, validation.model_dump_json()),
        )


def populate_display_metadata(connection: sqlite3.Connection) -> None:
    rows = connection.execute(
        """
        SELECT rev.id, rev.yaml, (
            SELECT metadata FROM corpus_sources WHERE revision_id = rev.id ORDER BY path, reported_commit LIMIT 1
        ) AS corpus_metadata
        FROM rule_revisions AS rev
        """
    )
    for row in rows:
        corpus = row["corpus_metadata"]
        metadata = display_from_corpus(CorpusMetadata.model_validate_json(corpus)) if corpus else display_from_source(row["yaml"])
        save_display_metadata(connection, row["id"], metadata)


def save_display_metadata(connection: sqlite3.Connection, revision_id: str, metadata: RuleDisplayMetadata) -> None:
    connection.execute(
        "INSERT INTO rule_display_metadata (revision_id, data) VALUES (?, ?)",
        (revision_id, metadata.model_dump_json()),
    )


def read_facets(connection: sqlite3.Connection) -> RuleFacets:
    def values(field: str) -> list[str]:
        return [row[0] for row in connection.execute(
            f"SELECT DISTINCT {field} AS label {CURRENT_REVISIONS} "
            "WHERE root.deleted_at IS NULL AND label IS NOT NULL ORDER BY label"
        )]

    tags = [row[0] for row in connection.execute(
        f"""SELECT DISTINCT tag.value {CURRENT_REVISIONS} JOIN json_each(display.data, '$.attack_tags') AS tag
            WHERE root.deleted_at IS NULL ORDER BY tag.value"""
    )]
    return RuleFacets(platforms=values(PLATFORM), sigma_statuses=values(SIGMA_STATUS), attack_tags=tags)


def active_library_snapshot(connection: sqlite3.Connection) -> LibraryDeletionSnapshot:
    rows = connection.execute(
        f"""SELECT root.id, rev.id {LATEST_REVISIONS}
            WHERE root.deleted_at IS NULL ORDER BY root.id"""
    )
    digest = hashlib.sha256()
    total = 0
    for rule_id, revision_id in rows:
        digest.update(f"{rule_id}:{revision_id}\n".encode("utf-8"))
        total += 1
    return LibraryDeletionSnapshot(total=total, fingerprint=digest.hexdigest())


def source_hash(payload: RuleInput) -> str:
    return hashlib.sha256(payload.yaml.encode("utf-8")).hexdigest()


def now() -> str:
    return datetime.now(UTC).isoformat()


def attach_import(
    connection: sqlite3.Connection, payload: RuleInput, validation: Validation, digest: str,
    metadata: RuleDisplayMetadata | None = None,
) -> tuple[str, Literal["imported", "existing", "restored"]]:
    existing = connection.execute(
        "SELECT id, deleted_at FROM rules WHERE import_filename = ? AND import_sha256 = ?",
        (payload.filename, digest),
    ).fetchone()
    if existing is not None:
        rule_id = existing["id"]
        if existing["deleted_at"] is not None:
            connection.execute("UPDATE rules SET deleted_at = NULL WHERE id = ?", (rule_id,))
            return rule_id, "restored"
        return rule_id, "existing"

    rule_id = str(uuid4())
    created_at = now()
    connection.execute(
        "INSERT INTO rules (id, created_at, import_filename, import_sha256) VALUES (?, ?, ?, ?)",
        (rule_id, created_at, payload.filename, digest),
    )
    insert_revision(connection, rule_id, 1, payload, validation, digest, created_at, metadata)
    return rule_id, "imported"


def insert_revision(
    connection: sqlite3.Connection, rule_id: str, number: int, payload: RuleInput,
    validation: Validation, digest: str, saved_at: str,
    metadata: RuleDisplayMetadata | None = None,
) -> None:
    revision_id = str(uuid4())
    connection.execute(
        """
        INSERT INTO rule_revisions (id, rule_id, number, filename, yaml, sha256, saved_at, title, status, validation)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (revision_id, rule_id, number, payload.filename, payload.yaml, digest, saved_at,
         validation.title, validation.status.value, validation.model_dump_json()),
    )
    save_display_metadata(connection, revision_id, metadata or display_from_source(payload.yaml))


def current_row(connection: sqlite3.Connection, rule_id: str) -> sqlite3.Row | None:
    return connection.execute(
        f"SELECT {SUMMARY_COLUMNS}, rev.yaml {CURRENT_REVISIONS} WHERE root.id = ?", (rule_id,)
    ).fetchone()


def require_current(connection: sqlite3.Connection, rule_id: str) -> RuleDetail:
    row = current_row(connection, rule_id)
    if row is None:
        raise RuleNotFound("That rule was not found.")
    return detail(connection, row)


def saved_revision(connection: sqlite3.Connection, rule_id: str, number: int) -> RuleDetail:
    row = connection.execute(
        f"""
        SELECT {SUMMARY_COLUMNS}, rev.yaml
        FROM rules AS root JOIN rule_revisions AS rev ON root.id = rev.rule_id
        {PROFILE_JOIN}
        {DISPLAY_JOIN}
        WHERE root.id = ? AND rev.number = ?
        """,
        (rule_id, number),
    ).fetchone()
    if row is None:
        raise RuleNotFound("That revision was not found.")
    return detail(connection, row)


def summary(row: sqlite3.Row) -> RuleSummary:
    return RuleSummary(
        id=row["id"], filename=row["filename"], sha256=row["sha256"], imported_at=row["created_at"],
        origin="imported" if row["import_filename"] is not None else "authored",
        starred=bool(row["starred"]),
        revision=RevisionIdentity(id=row["revision_id"], number=row["number"], saved_at=row["saved_at"]),
        validation=Validation.model_validate_json(row["validation"]),
        metadata=RuleDisplayMetadata.model_validate_json(row["display_metadata"] or "{}"),
    )


def detail(connection: sqlite3.Connection, row: sqlite3.Row) -> RuleDetail:
    derived_from = None
    if row["source_revision_id"] is not None:
        parent = connection.execute(
            "SELECT id, rule_id, number FROM rule_revisions WHERE id = ?", (row["source_revision_id"],),
        ).fetchone()
        if parent is not None:
            derived_from = RuleDerivation(rule_id=parent["rule_id"], revision_id=parent["id"],
                                          revision_number=parent["number"])
    saved_validation = None
    if row["saved_validation"] != row["validation"]:
        saved_validation = Validation.model_validate_json(row["saved_validation"])
    return RuleDetail(
        **summary(row).model_dump(), yaml=row["yaml"], saved_validation=saved_validation,
        derived_from=derived_from, deleted_at=row["deleted_at"],
    )
