"""Bounded Z3 comparisons and independently checked abstract witnesses."""

import hashlib
import math
import string
from time import perf_counter
from typing import Literal
from uuid import UUID, uuid4

import z3
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sigma.types import SpecialChars

from .formal_ir import (
    FORMAL_FIELDS, FORMAL_PROFILE, MAX_FIELD_LENGTH, MAX_PREDICATES,
    BooleanGroup, ConditionCheck, FieldPattern, FieldRegex, MissingField, Negated, Predicate, RulePredicate,
    SameValue, UnsupportedRule, compile_rule, domain_text, evaluate,
)
from .formal_regex import CHARACTERS, DASH_VARIANTS, FOLDED_CHARACTERS, CharacterSet, encode_regex, expand_case
from .models import SHA256
from .store import RevisionSource, now

DEFAULT_BUDGET_MS = 1800
MAX_TOTAL_BUDGET_MS = 5000
MAX_QUERY_BUDGET_MS = 15000
BudgetScope = Literal["total", "per_query"]
Relation = Literal[
    "equivalent", "left_contains_right", "right_contains_left", "overlap", "disjoint",
    "left_empty", "right_empty", "both_empty", "unknown", "unsupported",
]
Region = Literal["left", "right", "shared", "left_only", "right_only"]
QueryState = Literal["sat", "unsat", "unknown", "timeout"]


class FormalComparisonInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    left_revision_id: UUID
    right_revision_id: UUID
    budget_ms: int = Field(default=DEFAULT_BUDGET_MS, ge=1, le=MAX_QUERY_BUDGET_MS)
    budget_scope: BudgetScope = "total"

    @model_validator(mode="after")
    def check_total_budget(self) -> "FormalComparisonInput":
        if self.budget_scope == "total" and self.budget_ms > MAX_TOTAL_BUDGET_MS:
            raise ValueError(f"The total budget cannot exceed {MAX_TOTAL_BUDGET_MS} ms.")
        return self


class FormalProfile(BaseModel):
    id: str = FORMAL_PROFILE
    solver_version: str = Field(default_factory=z3.get_version_string)
    product: str = "windows"
    category: str = "process_creation"
    field_type: str = "optional string"
    fields: list[str] = Field(default_factory=lambda: sorted(FORMAL_FIELDS))
    max_length: int = MAX_FIELD_LENGTH
    max_predicates: int = MAX_PREDICATES
    alphabet: str = "Printable ASCII and the three Unicode windash variants"
    case_policy: str = "ASCII case-insensitive Sigma strings. Regex is case-sensitive unless its flags opt into case folding."
    presence_policy: str = "Omitted field represents null. Empty strings are present."


class FormalRuleRef(BaseModel):
    rule_id: str
    revision_id: str
    revision_number: int
    title: str
    sha256: SHA256
    static_profile: str


class AbstractEvent(BaseModel):
    fields: dict[str, str]
    absent_fields: list[str]


class WitnessRuleCheck(BaseModel):
    side: Literal["left", "right"]
    matched: bool
    conditions: list[ConditionCheck]


class FormalQuery(BaseModel):
    region: Region
    status: QueryState
    elapsed_ms: float
    witness: AbstractEvent | None = None
    witness_checks: list[WitnessRuleCheck] = Field(default_factory=list)
    reason: str | None = None


class FormalIssue(BaseModel):
    side: Literal["left", "right"]
    code: str
    message: str


class FormalComparison(BaseModel):
    id: UUID
    recorded_at: str
    profile: FormalProfile
    left: FormalRuleRef
    right: FormalRuleRef
    budget_ms: int
    budget_scope: BudgetScope = "total"
    relation: Relation
    queries: list[FormalQuery] = Field(default_factory=list)
    issues: list[FormalIssue] = Field(default_factory=list)


def formal_rule_ref(rule: RevisionSource) -> FormalRuleRef:
    return FormalRuleRef(
        rule_id=rule.rule_id, revision_id=rule.revision_id, revision_number=rule.number,
        title=rule.validation.title or rule.filename, sha256=rule.sha256,
        static_profile=rule.validation.profile_version,
    )


def compare_revisions(
    left: RevisionSource, right: RevisionSource, budget_ms: int, *, budget_scope: BudgetScope = "total",
) -> FormalComparison:
    compiled = []
    issues = []
    started_at = perf_counter()
    for side, rule in (("left", left), ("right", right)):
        try:
            if hashlib.sha256(rule.yaml.encode()).hexdigest() != rule.sha256:
                raise UnsupportedRule("source_hash_mismatch", "The saved rule source does not match its revision hash.")
            compiled.append(compile_rule(rule.yaml, rule.validation))
        except UnsupportedRule as exc:
            issues.append(FormalIssue(side=side, code=exc.code, message=str(exc)))
    if issues:
        relation, queries = "unsupported", []
    else:
        relation, queries = compare_predicates(
            compiled[0], compiled[1], budget_ms, started_at=started_at, budget_scope=budget_scope,
        )
    return FormalComparison(
        id=uuid4(), recorded_at=now(), profile=FormalProfile(), relation=relation, queries=queries, issues=issues,
        left=formal_rule_ref(left), right=formal_rule_ref(right), budget_ms=budget_ms, budget_scope=budget_scope,
    )


def compare_predicates(
    left: RulePredicate, right: RulePredicate, budget_ms: int = DEFAULT_BUDGET_MS, *,
    started_at: float | None = None, budget_scope: BudgetScope = "total",
) -> tuple[Relation, list[FormalQuery]]:
    start = perf_counter() if started_at is None else started_at
    deadline = start + budget_ms / 1000 if budget_scope == "total" else None
    problem = ComparisonProblem(left, right, deadline=deadline, query_budget_ms=budget_ms)
    queries = [problem.query("left", True, None), problem.query("right", None, True)]
    individual = tuple(query.status for query in queries)
    individual_resolved = all(state in {"sat", "unsat"} for state in individual)
    if not individual_resolved and budget_scope == "total":
        return "unknown", queries
    if individual == ("unsat", "unsat"):
        return "both_empty", queries
    if individual_resolved and individual[0] == "unsat":
        return "left_empty", queries
    if individual_resolved and individual[1] == "unsat":
        return "right_empty", queries

    shared = problem.query("shared", True, True)
    left_only = problem.query("left_only", True, False)
    right_only = problem.query("right_only", False, True)
    queries.extend((shared, left_only, right_only))
    if not individual_resolved or any(query.status not in {"sat", "unsat"} for query in (shared, left_only, right_only)):
        return "unknown", queries
    if shared.status == "unsat":
        return "disjoint", queries
    if left_only.status == right_only.status == "unsat":
        return "equivalent", queries
    if right_only.status == "unsat":
        return "left_contains_right", queries
    if left_only.status == "unsat":
        return "right_contains_left", queries
    return "overlap", queries


def solver_string(text: str, context: z3.Context) -> z3.SeqRef:
    # StringVal parses SMT Unicode escapes. Encode literal backslashes before constructing values.
    return z3.StringVal(text.replace("\\", r"\u{5c}"), ctx=context)


class ComparisonProblem:
    def __init__(self, left: RulePredicate, right: RulePredicate, *, deadline: float | None, query_budget_ms: int):
        self.left, self.right = left, right
        self.deadline = deadline
        self.query_budget_ms = query_budget_ms
        self.context = z3.Context()
        self.solver = z3.Solver(ctx=self.context)
        self.fields = sorted(left.fields | right.fields)
        self.original_case_fields = left.original_case_fields | right.original_case_fields
        self.values = {field: z3.String(field, ctx=self.context) for field in self.fields}
        self.present = {field: z3.Bool(f"{field}_present", ctx=self.context) for field in self.fields}
        self.character = z3.Union(*(z3.Range(self.string(start), self.string(end))
                                    for start, end in ((" ", "@"), ("[", "~"), (DASH_VARIANTS[0], DASH_VARIANTS[-1]))))
        self.text_domain = z3.Star(self.character)
        if self.original_case_fields:
            self.regex_character = z3.Union(self.character, z3.Range(self.string("A"), self.string("Z")))
            self.regex_domain = z3.Star(self.regex_character)
        for field in self.fields:
            value, present = self.values[field], self.present[field]
            domain = self.regex_domain if field in self.original_case_fields else self.text_domain
            self.solver.add(z3.InRe(value, domain), z3.Length(value) <= MAX_FIELD_LENGTH)
            self.solver.add(z3.Or(present, value == self.string("")))
        self.left_expr, self.right_expr = self.encode(left.expression), self.encode(right.expression)

    def string(self, text: str) -> z3.SeqRef:
        return solver_string(text, self.context)

    def encode(self, predicate: Predicate) -> z3.BoolRef:
        if isinstance(predicate, MissingField):
            return z3.Not(self.present[predicate.field])
        if isinstance(predicate, SameValue):
            return z3.And(self.present[predicate.field], self.present[predicate.other_field],
                          self.fold_value(predicate.field) == self.fold_value(predicate.other_field))
        if isinstance(predicate, Negated):
            return z3.Not(self.encode(predicate.term))
        if isinstance(predicate, BooleanGroup):
            join = z3.And if predicate.operation == "and" else z3.Or
            return join(*(self.encode(node) for node in predicate.terms))
        value = self.values[predicate.field]
        if isinstance(predicate, FieldRegex):
            search = predicate.search
            preserve_case = predicate.field in self.original_case_fields
            character = self.regex_character if preserve_case else self.character
            domain = self.regex_domain if preserve_case else self.text_domain
            characters = CHARACTERS if preserve_case else FOLDED_CHARACTERS
            parts = [encode_regex(search.language, self.string, character, characters=characters)]
            if not search.from_start:
                parts.insert(0, domain)
            if not search.to_end:
                parts.append(domain)
            match = z3.InRe(value, parts[0] if len(parts) == 1 else z3.Concat(*parts))
        elif predicate.field in self.original_case_fields:
            match = self.encode_folded_pattern(value, predicate.tokens)
        else:
            match = self.encode_pattern(value, predicate.tokens)
        return z3.And(self.present[predicate.field], match)

    def fold_value(self, field: str) -> z3.SeqRef:
        value = self.values[field]
        if field not in self.original_case_fields:
            return value
        char = z3.Const("ascii_case_character", z3.CharSort(self.context))
        folded = char
        for upper in string.ascii_uppercase:
            folded = z3.If(char == z3.CharVal(upper, self.context), z3.CharVal(upper.lower(), self.context), folded)
        return z3.SeqMap(z3.Lambda(char, folded), value)

    def encode_folded_pattern(self, value: z3.SeqRef, tokens: tuple[str | SpecialChars, ...]) -> z3.BoolRef:
        parts = []
        for token in tokens:
            if token is SpecialChars.WILDCARD_MULTI:
                parts.append(self.regex_domain)
            elif token is SpecialChars.WILDCARD_SINGLE:
                parts.append(self.regex_character)
            else:
                parts.extend(encode_regex(CharacterSet(expand_case({char}, True)), self.string, self.regex_character)
                             for char in token)
        if not parts:
            return value == self.string("")
        return z3.InRe(value, parts[0] if len(parts) == 1 else z3.Concat(*parts))

    def encode_pattern(self, value: z3.SeqRef, parts: tuple[str | SpecialChars, ...]) -> z3.BoolRef:
        if all(isinstance(token, str) for token in parts):
            return value == self.string("".join(parts))
        star = SpecialChars.WILDCARD_MULTI
        match parts:
            case (SpecialChars.WILDCARD_MULTI,):
                return z3.BoolVal(True, ctx=self.context)
            case (prefix, SpecialChars.WILDCARD_MULTI) if isinstance(prefix, str):
                return z3.PrefixOf(self.string(prefix), value)
            case (SpecialChars.WILDCARD_MULTI, suffix) if isinstance(suffix, str):
                return z3.SuffixOf(self.string(suffix), value)
            case (SpecialChars.WILDCARD_MULTI, needle, SpecialChars.WILDCARD_MULTI) if isinstance(needle, str):
                return z3.Contains(value, self.string(needle))
        fragments = [
            self.text_domain if token is star
            else self.character if token is SpecialChars.WILDCARD_SINGLE
            else z3.Re(self.string(token))
            for token in parts
        ]
        expression = fragments[0] if len(fragments) == 1 else z3.Concat(*fragments)
        return z3.InRe(value, expression)

    def query(self, name: Region, left: bool | None, right: bool | None) -> FormalQuery:
        started = perf_counter()
        timeout = self.query_budget_ms if self.deadline is None else math.floor((self.deadline - started) * 1000)
        if timeout < 1:
            return FormalQuery(region=name, status="timeout", elapsed_ms=0, reason="The total comparison budget expired.")
        self.solver.push()
        try:
            self.solver.set(timeout=timeout)
            for expected, expression in ((left, self.left_expr), (right, self.right_expr)):
                if expected is not None:
                    self.solver.add(expression if expected else z3.Not(expression))
            outcome = self.solver.check()
            elapsed = round((perf_counter() - started) * 1000, 2)
            if outcome == z3.unsat:
                return FormalQuery(region=name, status="unsat", elapsed_ms=elapsed)
            if outcome == z3.unknown:
                reason = self.solver.reason_unknown()
                status = "timeout" if reason in {"timeout", "canceled"} else "unknown"
                return FormalQuery(region=name, status=status, elapsed_ms=elapsed, reason=reason)
            event = self.abstract_event(self.solver.model())
            checks = self.check_witness(event, left, right)
            if checks is None:
                return FormalQuery(region=name, status="unknown", elapsed_ms=elapsed,
                                   reason="The independent evaluator did not confirm this model.")
            return FormalQuery(region=name, status="sat", elapsed_ms=elapsed, witness=event, witness_checks=checks)
        finally:
            self.solver.pop()

    def check_witness(
        self, event: AbstractEvent, left: bool | None, right: bool | None,
    ) -> list[WitnessRuleCheck] | None:
        if any(not domain_text(value) for value in event.fields.values()):
            return None
        sides: tuple[tuple[Literal["left", "right"], RulePredicate, bool | None], ...] = (
            ("left", self.left, left), ("right", self.right, right),
        )
        checks = []
        for side, rule, expected in sides:
            if expected is None:
                continue
            conditions: list[ConditionCheck] = []
            matched = evaluate(rule.expression, event.fields, conditions)
            if matched != expected:
                return None
            checks.append(WitnessRuleCheck(side=side, matched=matched, conditions=conditions))
        return checks

    def abstract_event(self, model: z3.ModelRef) -> AbstractEvent:
        values: dict[str, str] = {}
        for field in self.fields:
            if z3.is_true(model.eval(self.present[field], model_completion=True)):
                value = model.eval(self.values[field], model_completion=True)
                text = value.as_string()
                if not z3.is_true(z3.simplify(self.string(text) == value)):
                    # Z3 sometimes returns escape sequences from as_string(). Read exact character codes instead.
                    length = model.eval(z3.Length(value)).as_long()
                    text = "".join(chr(model.eval(z3.StrToCode(z3.SubString(value, index, 1))).as_long())
                                   for index in range(length))
                values[field] = text
        return AbstractEvent(fields=values, absent_fields=[field for field in self.fields if field not in values])
