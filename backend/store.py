import hashlib
import sqlite3
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from .models import Counts, ImportedRule, Outcome, RuleDetail, RuleInput, RulePage, RuleSummary, Validation

MIGRATION = Path(__file__).with_name("migrations") / "001_initial.sql"
SUMMARY_COLUMNS = "id, filename, sha256, imported_at, validation"


class RuleStore:
    def __init__(self, path: Path):
        self.path = path

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, timeout=10)
        connection.row_factory = sqlite3.Row
        return connection

    def initialize(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as connection:
            version = connection.execute("PRAGMA user_version").fetchone()[0]
            if version == 0:
                connection.executescript(MIGRATION.read_text(encoding="utf-8"))
            elif version != 1:
                raise RuntimeError(f"Unsupported rule database schema version {version}.")

    def import_rule(self, payload: RuleInput, validation: Validation) -> ImportedRule:
        digest = hashlib.sha256(payload.yaml.encode("utf-8")).hexdigest()
        with closing(self.connect()) as connection, connection:
            cursor = connection.execute(
                """
                INSERT INTO rules (id, filename, yaml, sha256, imported_at, title, status, validation)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (filename, sha256) DO NOTHING
                """,
                (str(uuid4()), payload.filename, payload.yaml, digest, datetime.now(UTC).isoformat(),
                 validation.title, validation.status.value, validation.model_dump_json()),
            )
            row = connection.execute(
                "SELECT * FROM rules WHERE filename = ? AND sha256 = ?", (payload.filename, digest)
            ).fetchone()
            return ImportedRule(created=cursor.rowcount == 1, rule=detail(row))

    def lookup(self, rule_id: str) -> RuleDetail | None:
        with closing(self.connect()) as connection:
            row = connection.execute("SELECT * FROM rules WHERE id = ?", (rule_id,)).fetchone()
            return detail(row) if row is not None else None

    def list_rules(self, query: str, status: Outcome | None, limit: int, offset: int) -> RulePage:
        conditions = []
        params: list[str] = []
        if query:
            conditions.append("(instr(lower(coalesce(title, '')), lower(?)) > 0 OR instr(lower(filename), lower(?)) > 0)")
            params.extend([query, query])
        if status:
            conditions.append("status = ?")
            params.append(status.value)
        where = f" WHERE {' AND '.join(conditions)}" if conditions else ""
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN")
            totals = {state: count for state, count in connection.execute("SELECT status, count(*) FROM rules GROUP BY status")}
            matches = connection.execute("SELECT count(*) FROM rules" + where, params).fetchone()[0]
            rows = connection.execute(
                f"SELECT {SUMMARY_COLUMNS} FROM rules{where} ORDER BY imported_at DESC, id DESC LIMIT ? OFFSET ?",
                [*params, limit, offset],
            ).fetchall()
        counts = Counts(total=sum(totals.values()), **{value.value: totals.get(value.value, 0) for value in Outcome})
        return RulePage(items=[summary(row) for row in rows], counts=counts, matches=matches)


def summary(row: sqlite3.Row) -> RuleSummary:
    return RuleSummary(
        id=row["id"], filename=row["filename"], sha256=row["sha256"], imported_at=row["imported_at"],
        validation=Validation.model_validate_json(row["validation"]),
    )


def detail(row: sqlite3.Row) -> RuleDetail:
    return RuleDetail(**summary(row).model_dump(), yaml=row["yaml"])
