import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.main import create_app
from backend.models import PROFILE_VERSION, Check, Diagnostic, Outcome, RuleInput, Validation
from backend.store import MIGRATIONS, MIGRATION_DIR, apply_migration, insert_revision, now, source_hash
from backend.validation import validate_rule

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")


def example(field: str) -> str:
    return SAMPLE.replace("    Image|contains: '\\Downloads\\'\n", f"    {field}\n")


class ProfileUpgradeTests(unittest.TestCase):
    def test_only_the_requested_modifier_and_null_shapes_are_admitted(self):
        for source in (
            example("CommandLine|contains|all: [inventory, summary]"),
            example("CommandLine: null"),
            example("CommandLine|contains|windash: ' -summary'"),
            example("CommandLine|re: '^inventory [0-9]+$'"),
            example("CommandLine|re|i: ['^inventory$', 'summary$']"),
            example("CommandLine|base64offset|contains: inventory"),
            example("User|fieldref: ParentUser"),
        ):
            validation = validate_rule(source)
            self.assertEqual((validation.status, validation.profile_version), (Outcome.ELIGIBLE, PROFILE_VERSION))
        for field in (
            "CommandLine|re|m: inventory",
            "CommandLine|re|i|s: inventory",
            "CommandLine|contains|all|windash: [inventory, summary]",
            "CommandLine|contains|all: inventory",
            "CommandLine|contains|all: [inventory]",
            "CommandLine|contains|all: [inventory, 3]",
            "CommandLine|contains: null",
            "CommandLine: [inventory, null]",
        ):
            with self.subTest(field=field):
                self.assertNotEqual(validate_rule(example(field)).status, Outcome.ELIGIBLE)

    def test_parser_errors_stay_distinct_from_excluded_modifier_chains(self):
        for field in (
            "CommandLine|re: '[inventory'",
            "CommandLine|re|i: '[inventory'",
            "CommandLine|base64offset|contains: 'invent*'",
            "User|fieldref: 'Parent*'",
        ):
            with self.subTest(field=field):
                validation = validate_rule(example(field))
                self.assertEqual(validation.status, Outcome.INVALID)
                self.assertEqual(validation.diagnostics[0].code, "sigma_parse")

        for field in (
            "CommandLine|base64offset: inventory",
            "CommandLine|base64|contains: inventory",
            "User|cased|fieldref: ParentUser",
        ):
            with self.subTest(field=field):
                validation = validate_rule(example(field))
                self.assertEqual(validation.sigma_check, Check.PASS)
                self.assertEqual(validation.status, Outcome.EXCLUDED)
                self.assertEqual(validation.diagnostics[0].code, "modifier")

    def test_upgrade_keeps_the_saved_check_and_reuses_the_same_revision_on_reimport(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        database = Path(folder) / "library.db"
        payload = RuleInput(filename="profile-example.yml", yaml=example(
            "CommandLine|contains|all: [inventory, summary]\n"
            "    ParentImage: null\n"
            "    ParentCommandLine|contains|windash: ' -summary'\n"
            "    Image|re: '^inventory[0-9]+$'\n"
            "    Description|re|i: '^inventory summary$'\n"
            "    CommandLine|base64offset|contains: inventory\n"
            "    User|fieldref: ParentUser"
        ))
        saved = Validation(
            status=Outcome.EXCLUDED, yaml_check=Check.PASS, sigma_check=Check.PASS, profile_check=Check.UNSUPPORTED,
            profile_version="windows-process-creation-v1", title="Lab Inventory From Downloads",
            diagnostics=[Diagnostic(code="modifier", message="Outside legacy profile")],
        )
        previous = saved.model_copy(update={"profile_version": "windows-process-creation-v3"})
        rule_id, saved_at = str(uuid4()), now()
        digest = source_hash(payload)
        with closing(sqlite3.connect(database)) as connection, connection:
            for migration in MIGRATIONS:
                apply_migration(connection, MIGRATION_DIR / migration)
            connection.execute(
                "INSERT INTO rules (id, created_at, import_filename, import_sha256, starred) VALUES (?, ?, ?, ?, 1)",
                (rule_id, saved_at, payload.filename, digest),
            )
            insert_revision(connection, rule_id, 1, payload, saved, digest, saved_at)
            revision_id = connection.execute("SELECT id FROM rule_revisions").fetchone()[0]
            connection.execute(
                """INSERT INTO rule_profile_validations (revision_id, profile_version, status, validation)
                   VALUES (?, ?, ?, ?)""",
                (revision_id, previous.profile_version, previous.status, previous.model_dump_json()),
            )

        url = f"/api/rules/{rule_id}/revisions"
        for _ in range(2):
            with TestClient(create_app(database, serve_frontend=False)) as client:
                page = client.get("/api/rules", params={"status": "eligible"}).json()
                self.assertEqual((page["matches"], page["counts"]["eligible"]), (1, 1))
                self.assertEqual(page["items"][0]["validation"]["profile_version"], PROFILE_VERSION)
                original = client.get(url + "/1").json()
                self.assertEqual(original["revision"], {"id": revision_id, "number": 1, "saved_at": saved_at})
                self.assertEqual(original["saved_validation"], saved.model_dump(mode="json"))
                self.assertEqual((original["yaml"], original["sha256"], original["starred"]), (payload.yaml, digest, True))
                self.assertEqual(client.get(url).json()["items"][0]["status"], "excluded")
                logic = client.get(url + "/1/logic").json()
                selections = {entry["name"]: entry["alternatives"] for entry in logic["selectors"]}
                self.assertEqual(selections["downloads"], [{
                    "CommandLine|contains|all": ["inventory", "summary"],
                    "ParentImage": None,
                    "ParentCommandLine|contains|windash": " -summary",
                    "Image|re": "^inventory[0-9]+$",
                    "Description|re|i": "^inventory summary$",
                    "CommandLine|base64offset|contains": "inventory",
                    "User|fieldref": "ParentUser",
                }])
                retry = client.post("/api/rules/import-folder", json={"files": {payload.filename: payload.yaml}}).json()
                item = retry["items"][0]
                self.assertEqual((item["rule_id"], item["revision_id"], item["status"], item["disposition"]),
                                 (rule_id, revision_id, "eligible", "existing"))
        with closing(sqlite3.connect(database)) as connection:
            self.assertEqual(connection.execute("SELECT validation FROM rule_revisions").fetchone()[0], saved.model_dump_json())
            assessments = dict(connection.execute("SELECT profile_version, validation FROM rule_profile_validations"))
            self.assertEqual(assessments[previous.profile_version], previous.model_dump_json())
            self.assertEqual(set(assessments), {previous.profile_version, PROFILE_VERSION})
