import tempfile
import unittest
from itertools import product
from pathlib import Path
from time import perf_counter
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
import yaml
import z3

from backend.formal_ir import compile_rule, evaluate
from backend.formal_solver import ComparisonProblem, FormalQuery, compare_predicates
from backend.main import create_app
from backend.validation import validate_rule


def rule(selectors, condition="pick"):
    return yaml.safe_dump({
        "title": "Benign formal relationship fixture",
        "logsource": {"product": "windows", "category": "process_creation"},
        "detection": {**selectors, "condition": condition},
    }, sort_keys=False, allow_unicode=True)


def pick(value, field="Image"):
    return rule({"pick": {field: value}})


def conditions(expression, **selections):
    return rule(selections, expression)


EXACT = pick("demo.exe")
SUFFIX = pick(".exe", "Image|endswith")
CONTAINS = pick("demo", "Image|contains")
MISSING = pick(None)
EMPTY = pick("")
ANY_PRESENT = pick("*")
NO_MATCH = conditions("pick and not pick", pick={"Image": "demo.exe"})
ALPHA = {"Image|contains": "alpha"}
BETA = {"Image|contains": "beta"}
FIXED_NAME = {"Image": "demo.exe"}
SAME_VALUE = pick("ParentImage", "Image|fieldref")

CASES = (
    ("case-insensitive literal", pick("DEMO.ExE"), EXACT, "equivalent"),
    ("distinct literals", EXACT, pick("viewer.exe"), "disjoint"),
    ("literal subset of suffix", EXACT, SUFFIX, "right_contains_left"),
    ("suffix contains literal", SUFFIX, EXACT, "left_contains_right"),
    ("substring and suffix overlap", CONTAINS, SUFFIX, "overlap"),
    ("literal subset of substring", EXACT, CONTAINS, "right_contains_left"),
    ("same prefix and glob", pick("demo", "Image|startswith"), pick("demo*"), "equivalent"),
    ("single-char versus repeated wildcard", pick("demo?"), pick("demo*"), "right_contains_left"),
    ("wildcard admits empty suffix", pick("demo*", "Image"), pick("demo"), "left_contains_right"),
    ("escaped star is literal", pick(r"demo\*"), pick("demo"), "disjoint"),
    ("escaped question mark is literal", pick(r"demo\?"), pick("demox"), "disjoint"),
    ("windows path case folding", pick(r"C:\Tools\Demo.exe"), pick(r"c:\tools\demo.exe"), "equivalent"),
    ("SMT unicode escape stays literal", pick(r"\u{61}"), pick("a"), "disjoint"),
    ("literal brackets stay literal", pick("demo[1]"), pick("demo1"), "disjoint"),
    ("distinct prefixes", pick("alpha", "Image|startswith"), pick("beta", "Image|startswith"), "disjoint"),
    ("missing matches complement of presence", MISSING, conditions("not present", present={"Image": "*"}), "equivalent"),
    ("missing is distinct from empty", MISSING, EMPTY, "disjoint"),
    ("empty is still present", EMPTY, ANY_PRESENT, "right_contains_left"),
    ("missing and literal are disjoint", MISSING, EXACT, "disjoint"),
    ("left predicate is contradictory", NO_MATCH, EXACT, "left_empty"),
    ("right predicate is contradictory", EXACT, NO_MATCH, "right_empty"),
    ("both predicates are contradictory", NO_MATCH, NO_MATCH, "both_empty"),
    ("negated null requires presence", conditions("not absent", absent={"Image": None}), ANY_PRESENT, "equivalent"),
    ("ordinary list means any", pick(["demo.exe", "viewer.exe"]),
     conditions("first or second", first=FIXED_NAME, second={"Image": "viewer.exe"}), "equivalent"),
    ("contains-all is conjunction", pick(["alpha", "beta"], "Image|contains|all"),
     conditions("alpha and beta", alpha=ALPHA, beta=BETA), "equivalent"),
    ("contains-all is a subset of contains-any", pick(["alpha", "beta"], "Image|contains|all"),
     pick(["alpha", "beta"], "Image|contains"), "right_contains_left"),
    ("multi-field map is conjunction", rule({"pick": {"Image": "demo.exe", "ParentImage": "desktop.exe"}}),
     conditions("image and parent", image=FIXED_NAME, parent={"ParentImage": "desktop.exe"}), "equivalent"),
    ("list of maps is disjunction", rule({"pick": [FIXED_NAME, {"ParentImage": "desktop.exe"}]}),
     conditions("image or parent", image=FIXED_NAME, parent={"ParentImage": "desktop.exe"}), "equivalent"),
    ("wildcard quantifier one means any", conditions("1 of choice_*", choice_a=ALPHA, choice_b=BETA),
     conditions("alpha or beta", alpha=ALPHA, beta=BETA), "equivalent"),
    ("wildcard quantifier all means conjunction", conditions("all of choice_*", choice_a=ALPHA, choice_b=BETA),
     conditions("alpha and beta", alpha=ALPHA, beta=BETA), "equivalent"),
    ("nested grouping distributes", conditions("alpha and (beta or demo)", alpha=ALPHA, beta=BETA, demo=FIXED_NAME),
     conditions("(alpha and beta) or (alpha and demo)", alpha=ALPHA, beta=BETA, demo=FIXED_NAME), "equivalent"),
    ("filter limits the base selector", conditions("ends and not excluded", ends={"Image|endswith": ".exe"}, excluded=FIXED_NAME),
     SUFFIX, "right_contains_left"),
    ("field reference contains equal literals", SAME_VALUE, rule({"pick": {"Image": "Demo", "ParentImage": "demo"}}),
     "left_contains_right"),
    ("field reference needs both values", SAME_VALUE, MISSING, "disjoint"),
    ("windash expansion contains Unicode dash", pick("-demo", "Image|contains|windash"), pick("—demo"), "left_contains_right"),
    ("Base64 offset expansion contains a known lane", pick("Inventory", "Image|base64offset|contains"),
     pick("SW52ZW50b3J5", "Image|contains"), "left_contains_right"),
    ("anchored case-sensitive regex", pick(r"^demo\.exe$", "Image|re"), EXACT, "right_contains_left"),
    ("anchored case-insensitive regex", pick(r"^demo\.exe$", "Image|re|i"), EXACT, "equivalent"),
)
FINITE_VALUES = (
    None, "", "a", "DEMO.EXE", "demo.exe", "viewer.exe", "desktop.exe", "demo", "demox", "DEMO*",
    "demo?", "demo[1]", "demo1", "C:\\Tools\\Demo.exe", r"\u{61}", "alpha", "beta", "alphabeta",
    "alpha demo", "—demo", "/demo", "other", "SW52ZW50b3J5", "ludmVudG9ye",
)


def compiled(source):
    return compile_rule(source, validate_rule(source))


def finite_regions(left, right):
    fields = sorted(left.fields | right.fields)
    matches = set()
    for row in product(FINITE_VALUES, repeat=len(fields)):
        event = {field: value for field, value in zip(fields, row) if value is not None}
        matches.add((evaluate(left.expression, event), evaluate(right.expression, event)))
    return matches - {(False, False)}


EXPECTED_REGIONS = {
    "equivalent": {(True, True)},
    "left_contains_right": {(True, True), (True, False)},
    "right_contains_left": {(True, True), (False, True)},
    "overlap": {(True, True), (True, False), (False, True)},
    "disjoint": {(True, False), (False, True)},
    "left_empty": {(False, True)},
    "right_empty": {(True, False)},
    "both_empty": set(),
}


class FormalSemanticsTests(unittest.TestCase):
    def test_regex_encoding_agrees_with_reference_on_bounded_examples(self):
        patterns = (
            r"(?i)^[a-z]:\\(?:Tools|bin)\\demo\.exe$",
            r"[a-zA-Z]:\\",
            r"\{[0-9A-Fa-f]{2,3}\}$",
            r"[^0-9]\d+?\s\w.{0,2}",
            r"(?i:demo)(?-i:EXE)",
            r"^(?:x{0}|[—–])$",
            r"a{2,}",
        )
        values = (*FINITE_VALUES, "{0eA}", "x12 demo!", "DEMOEXE", "DEM OEXE", "demoexe", "aaa", "aa", "a")
        for pattern in patterns:
            with self.subTest(pattern=pattern):
                rule = compiled(pick(pattern, "Image|re"))
                problem = ComparisonProblem(rule, rule, deadline=None, query_budget_ms=15000)
                for value in values:
                    problem.solver.push()
                    try:
                        if value is None:
                            problem.solver.add(z3.Not(problem.present["Image"]))
                        else:
                            representative = value if "Image" in rule.original_case_fields else value.lower()
                            problem.solver.add(problem.present["Image"],
                                               problem.values["Image"] == problem.string(representative))
                        event = {} if value is None else {"Image": value}
                        matches = evaluate(rule.expression, event)
                        problem.solver.add(problem.left_expr != matches)
                        self.assertEqual(problem.solver.check(), z3.unsat, value)
                    finally:
                        problem.solver.pop()

    def test_field_reference_keeps_case_insensitive_semantics_on_regex_fields(self):
        rule = compiled(conditions(
            "regex and reference",
            regex={"Image|re": "^DEMO$"},
            reference={"Image|fieldref": "ParentImage"},
        ))
        problem = ComparisonProblem(rule, rule, deadline=None, query_budget_ms=15000)
        event = {"Image": "DEMO", "ParentImage": "demo"}
        self.assertTrue(evaluate(rule.expression, event))
        for field, value in event.items():
            problem.solver.add(problem.present[field], problem.values[field] == problem.string(value))
        problem.solver.add(z3.Not(problem.left_expr))
        self.assertEqual(problem.solver.check(), z3.unsat)

    def test_semantic_fixtures_agree_with_finite_evaluator(self):
        self.assertGreaterEqual(len(CASES), 30)
        for name, a, b, expected in CASES:
            with self.subTest(name=name):
                left, right = compiled(a), compiled(b)
                self.assertEqual(finite_regions(left, right), EXPECTED_REGIONS[expected])
                relation, queries = compare_predicates(left, right, 4000)
                self.assertEqual(relation, expected, [(query.region, query.status, query.reason) for query in queries])
                for query in queries:
                    if query.status == "sat":
                        self.assertIsNotNone(query.witness)
                        event = query.witness.fields
                        actual = (evaluate(left.expression, event), evaluate(right.expression, event))
                        self.assertIn(actual, EXPECTED_REGIONS[expected])

    def test_expired_budget_returns_unresolved_queries(self):
        decision, queries = compare_predicates(compiled(EXACT), compiled(SUFFIX), 1, started_at=perf_counter() - 1)
        self.assertEqual(decision, "unknown")
        self.assertEqual([(query.region, query.status) for query in queries], [("left", "timeout"), ("right", "timeout")])
        self.assertTrue(all(query.witness is None for query in queries))

    def test_per_query_budget_keeps_later_regions_available(self):
        left, right = compiled(EXACT), compiled(SUFFIX)
        run_query = ComparisonProblem.query
        budgets = []

        def query(problem, name, require_left, require_right):
            budgets.append((name, problem.query_budget_ms, problem.deadline))
            if name == "right":
                return FormalQuery(region=name, status="timeout", elapsed_ms=15000)
            return run_query(problem, name, require_left, require_right)

        with patch.object(ComparisonProblem, "query", query):
            relation, queries = compare_predicates(left, right, 15000, budget_scope="per_query")

        self.assertEqual(relation, "unknown")
        self.assertEqual([query.status for query in queries], ["sat", "timeout", "sat", "unsat", "sat"])
        self.assertEqual(budgets, [
            (name, 15000, None) for name in ("left", "right", "shared", "left_only", "right_only")
        ])


class FormalRoutesTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "formal.sqlite3"
        self.client = self.enterContext(TestClient(create_app(self.path, serve_frontend=False)))

    def saved(self, filename, source):
        response = self.client.post("/api/rules", json={"filename": filename, "yaml": source})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["rule"]

    def compare(self, left, right):
        return self.client.post("/api/rules/formal-comparisons", json={
            "left_revision_id": left["revision"]["id"], "right_revision_id": right["revision"]["id"],
        })

    def test_comparison_persists_exact_revision_witnesses(self):
        left, right = self.saved("exact.yml", EXACT), self.saved("suffix.yml", SUFFIX)
        profile = self.client.get("/api/rules/formal-profile")
        self.assertEqual(profile.status_code, 200, profile.text)
        response = self.compare(left, right)
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.assertEqual(result["relation"], "right_contains_left")
        self.assertEqual(result["profile"], profile.json())
        self.assertEqual(result["left"]["revision_id"], left["revision"]["id"])
        self.assertEqual(result["right"]["sha256"], right["sha256"])
        self.assertEqual([query["region"] for query in result["queries"]], ["left", "right", "shared", "left_only", "right_only"])
        self.assertEqual(result["queries"][2]["witness"]["fields"], {"Image": "demo.exe"})
        self.assertEqual(result["queries"][2]["witness_checks"], [
            {"side": "left", "matched": True, "conditions": [
                {"field": "Image", "operator": "equals", "expected": "demo.exe", "met": True},
            ]},
            {"side": "right", "matched": True, "conditions": [
                {"field": "Image", "operator": "ends_with", "expected": ".exe", "met": True},
            ]},
        ])
        self.assertEqual(result["queries"][3]["witness_checks"], [])
        self.assertEqual([(check["side"], check["matched"], check["conditions"][0]["met"])
                          for check in result["queries"][4]["witness_checks"]],
                         [("left", False, False), ("right", True, True)])
        revision = self.client.post(f"/api/rules/{left['id']}/revisions", json={
            "filename": "exact.yml", "yaml": pick("viewer.dll"), "base_revision_id": left["revision"]["id"],
        })
        self.assertEqual(revision.status_code, 201, revision.text)
        with TestClient(create_app(self.path, serve_frontend=False)) as reopened:
            self.assertEqual(reopened.get(f"/api/rules/formal-comparisons/{result['id']}").json(), result)
        self.assertEqual(self.compare(revision.json()["rule"], right).json()["relation"], "disjoint")

    def test_witness_explanation_keeps_the_decisive_branch_and_negated_check(self):
        source = conditions(
            "(alternate or exact) and not excluded",
            alternate={"Image": "example.exe"}, exact={"Image": "demo.exe"},
            excluded={"CommandLine|contains": "--dry-run"},
        )
        left, right = self.saved("source.yml", source), self.saved("exact.yml", EXACT)
        result = self.compare(left, right).json()
        shared = next(query for query in result["queries"] if query["region"] == "shared")
        self.assertEqual(shared["status"], "sat")
        self.assertEqual(shared["witness_checks"][0], {
            "side": "left", "matched": True, "conditions": [
                {"field": "Image", "operator": "equals", "expected": "demo.exe", "met": True},
                {"field": "CommandLine", "operator": "contains", "expected": "--dry-run", "met": False},
            ],
        })

    def test_unsupported_sources_are_recorded_without_solver_claim(self):
        regular = self.saved("regex.yml", pick(r"\bdemo", "Image|re"))
        invalid = self.saved("invalid.yml", "title: [")
        result = self.compare(regular, invalid).json()
        self.assertEqual(regular["validation"]["status"], "eligible")
        self.assertEqual(result["relation"], "unsupported")
        self.assertEqual(result["queries"], [])
        self.assertEqual([(row["side"], row["code"]) for row in result["issues"]],
                         [("left", "formal_regex"), ("right", "static_ineligible")])
        self.assertEqual(self.client.get(f"/api/rules/formal-comparisons/{result['id']}").json(), result)

    def test_unknown_revisions_and_invalid_budgets(self):
        rule = self.saved("baseline.yml", EXACT)
        absent = {"revision": {"id": str(uuid4())}}
        self.assertEqual(self.compare(rule, absent).status_code, 404)
        self.assertEqual(self.client.post("/api/rules/formal-comparisons", json={
            "left_revision_id": rule["revision"]["id"], "right_revision_id": rule["revision"]["id"], "budget_ms": 9000,
        }).status_code, 422)
        self.assertEqual(self.compare(rule, rule).json()["relation"], "equivalent")

    def test_per_query_budget_is_bounded_and_persisted(self):
        left, right = self.saved("exact.yml", EXACT), self.saved("suffix.yml", SUFFIX)
        payload = {"left_revision_id": left["revision"]["id"], "right_revision_id": right["revision"]["id"],
                   "budget_ms": 15000, "budget_scope": "per_query"}
        response = self.client.post("/api/rules/formal-comparisons", json=payload)
        self.assertEqual(response.status_code, 201, response.text)
        evidence = response.json()
        self.assertEqual((evidence["budget_ms"], evidence["budget_scope"]), (15000, "per_query"))
        self.assertEqual(evidence["relation"], "right_contains_left")
        self.assertEqual(self.client.get(f"/api/rules/formal-comparisons/{evidence['id']}").json(), evidence)
        self.assertEqual(self.client.post("/api/rules/formal-comparisons", json={
            **payload, "budget_ms": 15001,
        }).status_code, 422)
