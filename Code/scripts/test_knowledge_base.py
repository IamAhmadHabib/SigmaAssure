from datetime import date
from pathlib import Path
import tempfile
import unittest

from validate_knowledge_base import VAULT_NAME, frontmatter, note_targets, source_change_warnings


class KnowledgeBaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        self.vault = self.repo / VAULT_NAME
        (self.repo / "AGENTS.md").write_text("# Agents", encoding="utf-8")
        self.required = {
            "00 - Index/Home.md", "00 - Index/Knowledge Base Map.md",
            "09 - Project Memory/Current Project State.md", "09 - Project Memory/Session Handover.md",
            "09 - Project Memory/Pending Tasks.md", "09 - Project Memory/Changelog.md",
            "08 - Decisions/Architecture Decision Records.md",
        }
        for rel in self.required:
            self.write(rel, "[[Home]]")
        self.write("00 - Index/Home.md", "\n".join(
            f"[[{Path(rel).stem}]]" for rel in sorted(self.required) if Path(rel).stem != "Home"
        ))

    def write(self, path, contents, date_value="2026-12-11"):
        note = self.vault / path
        note.parent.mkdir(parents=True, exist_ok=True)
        note.write_text(
            f"---\nstatus: current\nlast-updated: {date_value}\ntags:\n  - sigmaassure\n---\n"
            f"# {note.stem}\n\n{contents}\n", encoding="utf-8",
        )
        return note

    def validate(self, today=date(2026, 12, 11)):
        return note_targets(self.vault.resolve(), self.repo.resolve(), 30, today)

    def test_valid_note_graph_and_local_markdown(self):
        (self.repo / "Proof file.txt").write_text("evidence", encoding="utf-8")
        self.write("09 - Project Memory/Pending Tasks.md",
                   "[[Home#Home|Index]] and [proof](../../Proof%20file.txt)")
        self.assertEqual((len(self.required), [], []), self.validate())

    def test_detects_broken_links_and_sections(self):
        self.write("09 - Project Memory/Pending Tasks.md",
                   "[[Home]] [[Absent Note]] [[Home#Absent Section]] [broken](gone.md)")
        messages = " ".join(self.validate()[1])
        for expected in ("unresolved WikiLink", "Missing heading", "Broken or external local target"):
            self.assertIn(expected, messages)

    def test_checkout_can_allow_only_known_local_word_documents(self):
        self.write("09 - Project Memory/Pending Tasks.md",
                   "[[Home]] [baseline](../../Resources/Archive/Baseline-Documents/SigmaAssure%20SRS%20v1.2.docx) "
                   "[current](../../Reports/SigmaAssure%20Final%20SRS.docx) [other](../../missing.docx)")

        strict_errors = self.validate()[1]
        self.assertEqual(3, len(strict_errors))
        _, checkout_errors, _ = note_targets(
            self.vault.resolve(), self.repo.resolve(), 30, date(2026, 12, 11),
            allow_missing_local_documents=True,
        )
        self.assertEqual(2, len(checkout_errors))
        self.assertIn("missing.docx", " ".join(checkout_errors))
        self.assertIn("Reports/SigmaAssure", " ".join(checkout_errors))

    def test_detects_unreachable_component_even_with_backlinks(self):
        self.write("Disconnected/Island A.md", "[[Island B]]")
        self.write("Disconnected/Island B.md", "[[Island A]]")
        self.assertIn("Note unreachable from Home", " ".join(self.validate()[1]))

    def test_detects_orphans_and_ambiguous_titles(self):
        self.write("Disconnected/Orphan.md", "Unlinked body")
        self.write("Disconnected/Changelog.md", "[[Home]]")
        messages = " ".join(self.validate()[1])
        self.assertIn("Orphan note", messages)
        self.assertIn("Ambiguous Obsidian note title", messages)

    def test_ignores_literal_examples(self):
        ticks = chr(96)
        self.write("09 - Project Memory/Pending Tasks.md",
                   "[[Home]]\n" + ticks * 3 + "\n[[Literal]]\n" + ticks * 3
                   + "\n" + ticks + "[[Inline Literal]]" + ticks + "\n<!-- [[Example]] -->")
        self.assertEqual([], self.validate()[1])

    def test_invalid_date_and_status(self):
        updated, _, errors = frontmatter("---\nstatus: imaginary\nlast-updated: 2026-13-01\n---\n")
        self.assertIsNone(updated)
        self.assertEqual(3, len(errors))

    def test_stale_handover_is_a_warning(self):
        count, errors, warnings = self.validate(date(2027, 2, 1))
        self.assertEqual(len(self.required), count)
        self.assertEqual([], errors)
        self.assertTrue(any("Session Handover" in item for item in warnings))

    def test_reports_source_changes_without_technical_notes(self):
        self.assertTrue(source_change_warnings(["Code/backend/rules.py"]))
        self.assertEqual([], source_change_warnings([
            "Code/backend/rules.py", f"{VAULT_NAME}/09 - Project Memory/Current Project State.md",
            f"{VAULT_NAME}/09 - Project Memory/Session Handover.md",
            f"{VAULT_NAME}/09 - Project Memory/Changelog.md",
            f"{VAULT_NAME}/03 - Architecture/Backend Architecture.md",
        ]))

    def test_validates_reference_definition_and_local_fragment(self):
        self.write("09 - Project Memory/Pending Tasks.md",
                   "[[Home]] and [context][def]\n\n[def]: ../00%20-%20Index/Home.md#broken")
        self.assertIn("Missing heading", " ".join(self.validate()[1]))


if __name__ == "__main__":
    unittest.main()
