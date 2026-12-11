import hashlib
import sqlite3
from contextlib import closing
from datetime import UTC, datetime, timedelta

from .detection_runs import (
    RUN_CONTRACT, DetectionResult, DetectionRun, DetectionRunInput, DetectionRunPage, DetectionRunSummary,
    EventDocument, EventInputRef, RunMatcher, RunRevision, RunRevisionRef, match_difference,
)
from .store import RevisionConflict, RuleNotFound, RuleStore, now

LEASE_SECONDS = 60
SUMMARY_QUERY = """
    SELECT run.id, run.state, run.created_at, run.finished_at, run.contract, run.matcher,
           run.filename, run.input_sha256, input.event_count, length(input.content) AS byte_count,
           baseline.source AS baseline, candidate.source AS candidate
    FROM detection_runs AS run
    JOIN detection_inputs AS input ON input.sha256 = run.input_sha256
    JOIN detection_run_revisions AS baseline ON baseline.run_id = run.id AND baseline.role = 'baseline'
    LEFT JOIN detection_run_revisions AS candidate ON candidate.run_id = run.id AND candidate.role = 'candidate'
"""


def summarize(row: sqlite3.Row) -> DetectionRunSummary:
    return DetectionRunSummary(
        id=row["id"], state=row["state"], created_at=row["created_at"], finished_at=row["finished_at"],
        inputs=EventInputRef(filename=row["filename"], sha256=row["input_sha256"],
                             byte_count=row["byte_count"], event_count=row["event_count"]),
        baseline=RunRevisionRef.model_validate_json(row["baseline"]),
        candidate=RunRevisionRef.model_validate_json(row["candidate"]) if row["candidate"] else None,
    )


class DetectionStore:
    def __init__(self, rules: RuleStore):
        self.rules = rules

    def recover(self) -> None:
        stamp = now()
        with closing(self.rules.connect()) as connection, connection:
            expired = connection.execute(
                "SELECT 1 FROM detection_runs WHERE state = 'running' AND expires_at <= ? LIMIT 1", (stamp,),
            ).fetchone()
            if expired:
                connection.execute(
                    """
                    UPDATE detection_runs SET state = 'interrupted', finished_at = ?, expires_at = NULL
                    WHERE state = 'running' AND expires_at <= ?
                    """,
                    (stamp, stamp),
                )

    def start(
        self, request: DetectionRunInput, events: EventDocument, matcher: RunMatcher, sources: list[RunRevisionRef],
    ) -> bool:
        run_id = str(request.request_id)
        self.recover()
        with closing(self.rules.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            existing = connection.execute(
                "SELECT filename, input_sha256 FROM detection_runs WHERE id = ?", (run_id,),
            ).fetchone()
            if existing:
                revisions = connection.execute(
                    "SELECT revision_id FROM detection_run_revisions WHERE run_id = ? ORDER BY role", (run_id,),
                ).fetchall()
                if (existing["filename"] != request.filename or existing["input_sha256"] != events.sha256
                        or [row[0] for row in revisions] != [str(source.revision_id) for source in sources]):
                    raise RevisionConflict("This request ID already identifies different run inputs.")
                return False
            created = datetime.now(UTC)
            connection.execute(
                "INSERT INTO detection_inputs VALUES (?, ?, ?) ON CONFLICT (sha256) DO NOTHING",
                (events.sha256, events.content, len(events.records)),
            )
            connection.execute(
                """
                INSERT INTO detection_runs
                    (id, input_sha256, filename, contract, matcher, state, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?, 'running', ?, ?)
                """,
                (run_id, events.sha256, request.filename, RUN_CONTRACT, matcher.model_dump_json(),
                 created.isoformat(), (created + timedelta(seconds=LEASE_SECONDS)).isoformat()),
            )
            connection.executemany(
                "INSERT INTO detection_run_revisions (run_id, role, revision_id, source) VALUES (?, ?, ?, ?)",
                [(run_id, source.role, str(source.revision_id), source.model_dump_json()) for source in sources],
            )
        return True

    def finish(self, run_id: str, results: list[tuple[RunRevisionRef, DetectionResult]]) -> None:
        with closing(self.rules.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            stamp = now()
            finished = connection.execute(
                """
                UPDATE detection_runs SET state = 'finished', finished_at = ?, expires_at = NULL
                WHERE id = ? AND state = 'running' AND expires_at > ?
                """,
                (stamp, run_id, stamp),
            )
            if finished.rowcount:
                connection.executemany(
                    "UPDATE detection_run_revisions SET result = ? WHERE run_id = ? AND role = ?",
                    [(result.model_dump_json(), run_id, source.role) for source, result in results],
                )

    def lookup(self, run_id: str) -> DetectionRun:
        self.recover()
        with closing(self.rules.connect()) as connection:
            # Read the header and per-revision results from one snapshot while a worker may finish.
            connection.execute("BEGIN")
            row = connection.execute(SUMMARY_QUERY + " WHERE run.id = ?", (run_id,)).fetchone()
            if row is None:
                raise RuleNotFound("The detection run was not found.")
            revisions = [
                RunRevision(
                    **RunRevisionRef.model_validate_json(item["source"]).model_dump(),
                    result=DetectionResult.model_validate_json(item["result"]) if item["result"] else None,
                )
                for item in connection.execute(
                    "SELECT source, result FROM detection_run_revisions WHERE run_id = ? ORDER BY role", (run_id,),
                )
            ]
        return DetectionRun(
            **summarize(row).model_dump(), contract=row["contract"], matcher=RunMatcher.model_validate_json(row["matcher"]),
            revisions=revisions, difference=match_difference(revisions),
        )

    def list(self, limit: int, offset: int) -> DetectionRunPage:
        self.recover()
        with closing(self.rules.connect()) as connection:
            connection.execute("BEGIN")
            total = connection.execute("SELECT count(*) FROM detection_runs").fetchone()[0]
            rows = connection.execute(
                SUMMARY_QUERY + " ORDER BY run.created_at DESC, run.id DESC LIMIT ? OFFSET ?", (limit, offset),
            ).fetchall()
        return DetectionRunPage(items=[summarize(row) for row in rows], total=total)

    def input_bytes(self, run_id: str) -> bytes:
        with closing(self.rules.connect()) as connection:
            row = connection.execute(
                """
                SELECT input.sha256, input.content FROM detection_inputs AS input
                JOIN detection_runs AS run ON input.sha256 = run.input_sha256 WHERE run.id = ?
                """,
                (run_id,),
            ).fetchone()
        if row is None:
            raise RuleNotFound("The detection run was not found.")
        if hashlib.sha256(row["content"]).hexdigest() != row["sha256"]:
            raise RevisionConflict("The stored event bytes differ from their recorded SHA-256.")
        return row["content"]
