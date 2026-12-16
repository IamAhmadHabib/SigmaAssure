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
            return FieldRegex(field, search)
        raise UnsupportedRule("formal_value", "This selector value is outside the formal string and presence profile.")


def evaluate(predicate: Predicate, event: Mapping[str, str]) -> bool:
    """Evaluate an abstract event without using solver operations."""
    if isinstance(predicate, FieldPattern):
        value = event.get(predicate.field)
        return value is not None and glob_accepts(predicate.tokens, value.lower())
    if isinstance(predicate, FieldRegex):
        value = event.get(predicate.field)
        return value is not None and predicate.search.matches(value)
    if isinstance(predicate, MissingField):
        return predicate.field not in event
    if isinstance(predicate, SameValue):
        left, right = event.get(predicate.field), event.get(predicate.other_field)
        return left is not None and right is not None and left.lower() == right.lower()
    if isinstance(predicate, Negated):
        return not evaluate(predicate.term, event)
    values = (evaluate(term, event) for term in predicate.terms)
    return all(values) if predicate.operation == "and" else any(values)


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
