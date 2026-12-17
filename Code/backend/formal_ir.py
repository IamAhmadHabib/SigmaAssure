"""Typed predicates for the published single-event relationship domain."""

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Literal

import yaml
from sigma.conditions import ConditionAND, ConditionFieldEqualsValueExpression, ConditionNOT, ConditionOR
from sigma.exceptions import SigmaError
from sigma.rule import SigmaRule
from sigma.types import SigmaExpansion, SigmaFieldReference, SigmaNull, SigmaRegularExpression, SigmaString, SpecialChars

from .formal_regex import ALPHABET, RegexSearch, UnsupportedRegex, compile_search
from .models import Outcome, Validation
from .rule_review import EVENT_DATA_FIELDS
from .validation import load_yaml

FORMAL_PROFILE = "process-creation-strings-v2"
MAX_FIELD_LENGTH = 512
MAX_PREDICATES = 256
FORMAL_FIELDS = frozenset(EVENT_DATA_FIELDS)
Token = str | SpecialChars


class UnsupportedRule(ValueError):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


@dataclass(frozen=True)
class FieldPattern:
    field: str
    tokens: tuple[Token, ...]


@dataclass(frozen=True)
class FieldRegex:
    field: str
    search: RegexSearch
    pattern: str


@dataclass(frozen=True)
class MissingField:
    field: str


@dataclass(frozen=True)
class SameValue:
    field: str
    other_field: str


@dataclass(frozen=True)
class BooleanGroup:
    operation: Literal["and", "or"]
    terms: tuple["Predicate", ...]


@dataclass(frozen=True)
class Negated:
    term: "Predicate"


Predicate = FieldPattern | FieldRegex | MissingField | SameValue | BooleanGroup | Negated
ConditionOperator = Literal["equals", "starts_with", "ends_with", "contains", "wildcard", "regex", "missing", "field_equals"]


@dataclass(frozen=True)
class ConditionCheck:
    field: str
    operator: ConditionOperator
    expected: str | None
    met: bool


@dataclass(frozen=True)
class RulePredicate:
    expression: Predicate
    fields: frozenset[str]
    original_case_fields: frozenset[str] = frozenset()


def domain_text(value: str) -> bool:
    return len(value) <= MAX_FIELD_LENGTH and all(char in ALPHABET for char in value)


def compile_rule(source: str, validation: Validation) -> RulePredicate:
    if validation.status != Outcome.ELIGIBLE:
        reason = validation.diagnostics[0].message if validation.diagnostics else "The static profile did not admit this revision."
        raise UnsupportedRule("static_ineligible", reason)
    try:
        rule = SigmaRule.from_dict(load_yaml(source))
        expanded = rule.detection.parsed_condition[0].parsed
    except (SigmaError, ValueError, yaml.YAMLError, TypeError, AttributeError, IndexError, KeyError) as exc:
        raise UnsupportedRule("condition_parse", "The saved Sigma predicate could not be translated.") from exc
    compiler = PredicateCompiler()
    expression = compiler.condition(expanded)
    return RulePredicate(expression, frozenset(compiler.fields), frozenset(compiler.original_case_fields))


class PredicateCompiler:
    def __init__(self):
        self.fields: set[str] = set()
        self.original_case_fields: set[str] = set()
        self.count = 0

    def count_node(self) -> None:
        self.count += 1
        if self.count > MAX_PREDICATES:
            raise UnsupportedRule("formal_size_limit", f"Expanded conditions exceed {MAX_PREDICATES} predicates.")

    def condition(self, node: object) -> Predicate:
        self.count_node()
        if isinstance(node, ConditionFieldEqualsValueExpression):
            self.require_field(node.field)
            return self.field_value(node.field, node.value)
        if isinstance(node, ConditionNOT) and len(node.args) == 1:
            return Negated(self.condition(node.args[0]))
        if isinstance(node, (ConditionAND, ConditionOR)) and node.args:
            operation = "and" if isinstance(node, ConditionAND) else "or"
            return BooleanGroup(operation, tuple(self.condition(child) for child in node.args))
        raise UnsupportedRule("formal_condition", "This condition has nodes outside the Boolean field profile.")

    def require_field(self, field: str) -> None:
        if field not in FORMAL_FIELDS:
            raise UnsupportedRule("formal_field", f"Field {field!r} is outside the declared Sysmon EventData field domain.")
        self.fields.add(field)

    def field_value(self, field: str, value: object) -> Predicate:
        if isinstance(value, SigmaExpansion) and value.values:
            terms = []
            for alternative in value.values:
                self.count_node()
                terms.append(self.field_value(field, alternative))
            return BooleanGroup("or", tuple(terms))
        if isinstance(value, SigmaNull):
            return MissingField(field)
        if isinstance(value, SigmaFieldReference) and not (value.starts_with or value.ends_with or value.cased):
            self.require_field(value.field)
            return SameValue(field, value.field)
        if type(value) is SigmaString:
            parts = tuple(value.iter_parts())
            literal = "".join(part for part in parts if isinstance(part, str))
            if not domain_text(literal):
                raise UnsupportedRule("formal_literal", "The pattern has characters or length outside the formal string domain.")
            return FieldPattern(field, tuple(part.lower() if isinstance(part, str) else part for part in parts))
        if isinstance(value, SigmaRegularExpression):
            flags = sum(value.sigma_to_python_flags[flag] for flag in value.flags)
            try:
                search = compile_search(str(value.regexp), flags, self.count_node)
            except UnsupportedRegex as exc:
                raise UnsupportedRule("formal_regex", str(exc)) from exc
            if search.needs_original_case:
                self.original_case_fields.add(field)
            modifier_flags = "".join(sorted(value.sigma_to_re_flag[flag] for flag in value.flags))
            pattern = f"/{value.regexp}/{modifier_flags}" if modifier_flags else str(value.regexp)
            return FieldRegex(field, search, pattern)
        raise UnsupportedRule("formal_value", "This selector value is outside the formal string and presence profile.")


def evaluate(predicate: Predicate, event: Mapping[str, str], checks: list[ConditionCheck] | None = None) -> bool:
    """Evaluate without solver operations and optionally retain decisive leaf checks."""
    if isinstance(predicate, Negated):
        return not evaluate(predicate.term, event, checks)
    if isinstance(predicate, BooleanGroup):
        continue_on = predicate.operation == "and"
        start = len(checks) if checks is not None else 0
        for term in predicate.terms:
            branch_start = len(checks) if checks is not None else 0
            if evaluate(term, event, checks) != continue_on:
                # A failed AND branch or a successful OR branch determines the group.
                if checks is not None:
                    del checks[start:branch_start]
                return not continue_on
        return continue_on

    field = predicate.field
    value = event.get(field)
    if isinstance(predicate, FieldPattern):
        met = value is not None and glob_accepts(predicate.tokens, value.lower())
        if checks is not None:
            operator, expected = describe_pattern(predicate.tokens)
    elif isinstance(predicate, FieldRegex):
        met = value is not None and predicate.search.matches(value)
        operator, expected = "regex", predicate.pattern
    elif isinstance(predicate, MissingField):
        met = field not in event
        operator, expected = "missing", None
    else:
        other = event.get(predicate.other_field)
        met = value is not None and other is not None and value.lower() == other.lower()
        operator, expected = "field_equals", predicate.other_field
    if checks is not None:
        checks.append(ConditionCheck(field, operator, expected, met))
    return met


def describe_pattern(tokens: tuple[Token, ...]) -> tuple[ConditionOperator, str]:
    star = SpecialChars.WILDCARD_MULTI
    match tokens:
        case (prefix, SpecialChars.WILDCARD_MULTI) if isinstance(prefix, str):
            return "starts_with", prefix
        case (SpecialChars.WILDCARD_MULTI, suffix) if isinstance(suffix, str):
            return "ends_with", suffix
        case (SpecialChars.WILDCARD_MULTI, needle, SpecialChars.WILDCARD_MULTI) if isinstance(needle, str):
            return "contains", needle
    if all(isinstance(token, str) for token in tokens):
        return "equals", "".join(token for token in tokens if isinstance(token, str))
    return "wildcard", "".join(
        "".join("\\" + char if char in r"\*?" else char for char in token)
        if isinstance(token, str) else "*" if token is star else "?"
        for token in tokens
    )


def glob_accepts(tokens: tuple[Token, ...], value: str) -> bool:
    offsets = {0}
    for token in tokens:
        if not offsets:
            return False
        if token is SpecialChars.WILDCARD_MULTI:
            offsets = set(range(min(offsets), len(value) + 1))
        elif token is SpecialChars.WILDCARD_SINGLE:
            offsets = {offset + 1 for offset in offsets if offset < len(value)}
        else:
            offsets = {offset + len(token) for offset in offsets if value.startswith(token, offset)}
    return len(value) in offsets
