"""Equivalent source forms for two modifiers the pinned Chainsaw loader rejects."""

import yaml
from sigma.exceptions import SigmaError
from sigma.rule import SigmaDetectionItem
from sigma.types import SigmaExpansion, SigmaString, SpecialChars

from .models import MAX_YAML_BYTES
from .validation import load_yaml


COMPATIBILITY_VERSION = "chainsaw-sigma-modifiers-v1"
SUPPORTED_REJECTIONS = frozenset({"unsupported modifiers - windash", "unsupported modifiers - i",
                                  "unsupported modifiers - i, windash"})
MODIFIER_REPLACEMENTS = {"contains|windash": "contains", "re|i": "re"}
MAX_EXPANDED_VALUES = 2048
REGEX_META = frozenset(r"\.^$|?*+()[]{}")


def compatible_source(source: bytes) -> bytes | None:
    """Return a separate input, keeping the saved source and its metadata intact."""
    try:
        document = load_yaml(source.decode("utf-8"))
        if not isinstance(document, dict) or not isinstance(document.get("detection"), dict):
            return None
        remaining = MAX_EXPANDED_VALUES
        detection = document["detection"]
        for name, selector in detection.items():
            if name in {"condition", "timeframe"}:
                continue
            for selection in selector if isinstance(selector, list) else [selector]:
                if not isinstance(selection, dict):
                    continue
                for key in tuple(selection):
                    if not isinstance(key, str):
                        return None
                    field, _, modifiers = key.partition("|")
                    if modifiers not in MODIFIER_REPLACEMENTS:
                        continue
                    replacement = field + "|" + MODIFIER_REPLACEMENTS[modifiers]
                    value = selection[key]
                    values = value if isinstance(value, list) else [value]
                    if modifiers == "re|i":
                        rewritten = ["(?i)" + pattern for pattern in values]
                    else:
                        rewritten = windash_values(key, values, remaining)
                        if replacement in selection:
                            # Keep the two separate AND terms on the same field.
                            replacement = field + "|re"
                            if field + "|re|i" in selection:
                                return None
                            rewritten = [literal_regex(literal) for literal in rewritten]
                    if replacement in selection:
                        return None
                    remaining -= len(rewritten)
                    if remaining < 0 or not rewritten:
                        return None
                    selection[replacement] = rewritten
                    del selection[key]
        if remaining == MAX_EXPANDED_VALUES:
            return None
        encoded = yaml.safe_dump(document, sort_keys=False, allow_unicode=True).encode("utf-8")
        return encoded if len(encoded) <= MAX_YAML_BYTES else None
    except (SigmaError, ValueError, TypeError, yaml.YAMLError, RecursionError):
        return None


def windash_values(key: str, values: list[str], limit: int) -> list[str]:
    variants: dict[str, None] = {}
    for value in values:
        item = SigmaDetectionItem.from_mapping(key, value)
        if len(item.value) != 1 or not isinstance(item.value[0], SigmaExpansion):
            raise ValueError("Expected a pySigma windash expansion.")
        group = item.value[0]
        if len(group.values) > limit:
            raise ValueError("The windash expansion exceeded the matcher input limit.")
        limit -= len(group.values)
        for alternative in group.values:
            if not isinstance(alternative, SigmaString):
                raise ValueError("Expected a string windash alternative.")
            parts = tuple(alternative.iter_parts())
            if (len(parts) < 3 or parts[0] is not SpecialChars.WILDCARD_MULTI
                    or parts[-1] is not SpecialChars.WILDCARD_MULTI
                    or not all(isinstance(part, str) for part in parts[1:-1])):
                raise ValueError("Only literal substring alternatives are supported by Chainsaw.")
            literal = "".join(parts[1:-1])
            if not literal or "*" in literal or "?" in literal:
                raise ValueError("Chainsaw needs an unambiguous literal substring.")
            variants[literal] = None
    return list(variants)


def literal_regex(literal: str) -> str:
    escaped = "".join("\\" + char if char in REGEX_META else char for char in literal)
    return "(?i-u:" + escaped + ")"
