"""Translate a bounded RE2-compatible subset over the formal event alphabet."""

import re
import string
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from re import _constants as op, _parser

import z3
from sigma.policy import default_policy


DASH_VARIANTS = "–—―"
ALPHABET = "".join(chr(code) for code in range(32, 127)) + DASH_VARIANTS
CHARACTERS = frozenset(ALPHABET)
FOLDED_CHARACTERS = frozenset(ALPHABET.lower())
MAX_REGEX_LENGTH = 2048
MAX_REPEAT = 512
WORD_CHARACTERS = frozenset(string.ascii_letters + string.digits + "_")
CATEGORIES = {
    op.CATEGORY_DIGIT: frozenset(string.digits),
    op.CATEGORY_NOT_DIGIT: frozenset(ALPHABET) - frozenset(string.digits),
    op.CATEGORY_SPACE: frozenset(" "),
    op.CATEGORY_NOT_SPACE: frozenset(ALPHABET) - frozenset(" "),
    op.CATEGORY_WORD: WORD_CHARACTERS,
    op.CATEGORY_NOT_WORD: frozenset(ALPHABET) - WORD_CHARACTERS,
}


class UnsupportedRegex(ValueError):
    pass


@dataclass(frozen=True)
class CharacterSet:
    characters: frozenset[str]


@dataclass(frozen=True)
class Sequence:
    terms: tuple["Regex", ...]


@dataclass(frozen=True)
class Alternative:
    terms: tuple["Regex", ...]


@dataclass(frozen=True)
class Repeat:
    term: "Regex"
    minimum: int
    maximum: int | None


Regex = str | CharacterSet | Sequence | Alternative | Repeat


@dataclass(frozen=True)
class RegexSearch:
    language: Regex
    from_start: bool
    to_end: bool
    needs_original_case: bool
    matches: Callable[[str], bool]


def compile_search(pattern: str, flags: int, count_node: Callable[[], None]) -> RegexSearch:
    if len(pattern) > MAX_REGEX_LENGTH or any(syntax in pattern for syntax in ("[:", "[.", "[=")):
        raise UnsupportedRegex("Use a pattern of at most 2,048 characters and explicit character classes.")
    try:
        parsed = _parser.parse(pattern, flags)
    except (re.error, OverflowError, RecursionError) as exc:
        raise UnsupportedRegex("The regex cannot be parsed in the formal subset.") from exc
    if parsed.state.flags & ~(re.IGNORECASE | re.UNICODE):
        raise UnsupportedRegex("The formal profile supports case-insensitive regex flags only.")

    nodes = list(parsed)
    from_start = bool(nodes and nodes[0] in ((op.AT, op.AT_BEGINNING), (op.AT, op.AT_BEGINNING_STRING)))
    if from_start:
        nodes.pop(0)
    to_end = bool(nodes and nodes[-1] in ((op.AT, op.AT_END), (op.AT, op.AT_END_STRING)))
    if to_end:
        nodes.pop()

    try:
        language = translate(nodes, bool(parsed.state.flags & re.IGNORECASE), count_node)
    except RecursionError as exc:
        raise UnsupportedRegex("The regex is nested too deeply for the formal profile.") from exc
    engine = default_policy.regex_engine
    try:
        reference = engine.compile(pattern, flags)
    except engine.error as exc:
        raise UnsupportedRegex("The regex is outside the reference engine's syntax.") from exc
    return RegexSearch(language, from_start, to_end, needs_original_case(language),
                       lambda text: reference.search(text) is not None)


def needs_original_case(term: Regex) -> bool:
    if isinstance(term, str):
        return term.lower() != term.upper()
    if isinstance(term, CharacterSet):
        return term.characters != expand_case(term.characters, True)
    if isinstance(term, Repeat):
        return term.maximum != 0 and needs_original_case(term.term)
    return any(needs_original_case(child) for child in term.terms)


def translate(nodes, ignore_case: bool, count_node: Callable[[], None]) -> Regex:
    terms: list[Regex] = []
    for kind, value in nodes:
        count_node()
        if kind == op.LITERAL and not ignore_case:
            term = literal(value)
            if terms and isinstance(terms[-1], str):
                terms[-1] += term
                continue
        elif kind == op.LITERAL:
            term = CharacterSet(expand_case({literal(value)}, ignore_case))
        elif kind == op.NOT_LITERAL:
            term = CharacterSet(frozenset(ALPHABET) - expand_case({literal(value)}, ignore_case))
        elif kind == op.ANY:
            term = CharacterSet(frozenset(ALPHABET))
        elif kind == op.IN:
            term = character_class(value, ignore_case)
        elif kind == op.SUBPATTERN:
            _, added, removed, children = value
            if (added | removed) & ~re.IGNORECASE:
                raise UnsupportedRegex("Scoped regex flags are limited to case sensitivity.")
            active_flags = (re.IGNORECASE if ignore_case else 0) | added
            inner_ignore_case = bool(active_flags & ~removed & re.IGNORECASE)
            term = translate(children, inner_ignore_case, count_node)
        elif kind == op.BRANCH:
            term = Alternative(tuple(translate(branch, ignore_case, count_node) for branch in value[1]))
        elif kind in (op.MAX_REPEAT, op.MIN_REPEAT):
            minimum, upper, children = value
            maximum = None if upper == op.MAXREPEAT else upper
            if minimum > MAX_REPEAT or (maximum is not None and maximum > MAX_REPEAT):
                raise UnsupportedRegex(f"Explicit repetition bounds must be at most {MAX_REPEAT}.")
            term = Repeat(translate(children, ignore_case, count_node), minimum, maximum)
        else:
            raise UnsupportedRegex("This regex uses a construct outside the formal subset, such as an internal anchor or a word boundary.")
        terms.append(term)
    return terms[0] if len(terms) == 1 else Sequence(tuple(terms))


def literal(code: int) -> str:
    char = chr(code)
    if char not in ALPHABET:
        raise UnsupportedRegex("Regex literals must be inside the printable formal alphabet.")
    return char


def expand_case(chars: Iterable[str], ignore_case: bool) -> frozenset[str]:
    if ignore_case:
        return frozenset(variant for char in chars for variant in (char.lower(), char.upper()))
    return frozenset(chars)


def character_class(nodes, ignore_case: bool) -> CharacterSet:
    negate = nodes[0][0] == op.NEGATE
    chars: set[str] = set()
    for kind, value in nodes[1:] if negate else nodes:
        if kind == op.LITERAL:
            chars.add(literal(value))
        elif kind == op.RANGE:
            lo, hi = map(literal, value)
            if not ((lo <= hi <= "~") or (lo in DASH_VARIANTS and hi in DASH_VARIANTS)):
                raise UnsupportedRegex("Regex ranges must stay inside one interval of the formal alphabet.")
            chars.update(char for char in ALPHABET if lo <= char <= hi)
        elif kind == op.CATEGORY and value in CATEGORIES:
            chars.update(CATEGORIES[value])
        else:
            raise UnsupportedRegex("This character class is outside the formal subset.")
    expanded = expand_case(chars, ignore_case)
    return CharacterSet(frozenset(ALPHABET) - expanded if negate else expanded)


def encode_regex(
    term: Regex, string_value: Callable[[str], z3.SeqRef], any_character: z3.ReRef, *,
    characters: frozenset[str] = CHARACTERS,
) -> z3.ReRef:
    if isinstance(term, str):
        return z3.Re(string_value(term))
    if isinstance(term, CharacterSet):
        admitted = term.characters & characters
        if admitted == characters:
            return any_character
        ranges: list[tuple[str, str]] = []
        for char in sorted(admitted):
            if ranges and ord(char) == ord(ranges[-1][1]) + 1:
                ranges[-1] = (ranges[-1][0], char)
            else:
                ranges.append((char, char))
        parts = [z3.Range(string_value(lo), string_value(hi)) for lo, hi in ranges]
        if not parts:
            return z3.Empty(any_character.sort())
        return parts[0] if len(parts) == 1 else z3.Union(*parts)
    if isinstance(term, Repeat):
        body = encode_regex(term.term, string_value, any_character, characters=characters)
        if term.maximum is None:
            return z3.Star(body) if term.minimum == 0 else z3.Loop(body, term.minimum)
        if term.maximum == 0:
            return z3.Re(string_value(""))
        return z3.Loop(body, term.minimum, term.maximum)
    parts = [encode_regex(child, string_value, any_character, characters=characters) for child in term.terms]
    if not parts:
        return z3.Re(string_value(""))
    if len(parts) == 1:
        return parts[0]
    return z3.Union(*parts) if isinstance(term, Alternative) else z3.Concat(*parts)
