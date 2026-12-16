from collections.abc import Mapping

import yaml
from sigma.exceptions import SigmaError
from sigma.rule import SigmaRule
from yaml.events import AliasEvent, CollectionEndEvent, CollectionStartEvent
from yaml.nodes import MappingNode

from .models import Check, Diagnostic, Outcome, Validation

CONTAINS_ALL = ("contains", "all")
PROFILE_MODIFIERS = frozenset({
    (), ("contains",), ("startswith",), ("endswith",), CONTAINS_ALL,
    ("contains", "windash"), ("re",), ("re", "i"),
    ("base64offset", "contains"), ("fieldref",),
})
MAX_YAML_DEPTH = 24
MAX_YAML_EVENTS = 4096


class RuleYamlError(ValueError):
    def __init__(self, code: str, message: str, line: int | None = None):
        super().__init__(message)
        self.code = code
        self.line = line


class UniqueKeyLoader(yaml.SafeLoader):
    def construct_mapping(self, node: MappingNode, deep: bool = False) -> dict:
        keys = set()
        for key_node, _ in node.value:
            key = self.construct_object(key_node, deep=deep)
            if not isinstance(key, str):
                raise RuleYamlError("yaml_key", "Use string keys in Sigma YAML.", key_node.start_mark.line + 1)
            if key in keys:
                raise RuleYamlError("yaml_duplicate", f"Duplicate key {key!r}.", key_node.start_mark.line + 1)
            keys.add(key)
        return super().construct_mapping(node, deep=deep)


def load_yaml(source: str) -> object:
    depth = 0
    for count, event in enumerate(yaml.parse(source, Loader=UniqueKeyLoader), start=1):
        if isinstance(event, CollectionStartEvent):
            depth += 1
        elif isinstance(event, CollectionEndEvent):
            depth -= 1
        if count > MAX_YAML_EVENTS or depth > MAX_YAML_DEPTH:
            raise RuleYamlError("yaml_complexity", "This rule exceeds the YAML structure limit.", event.start_mark.line + 1)
        if isinstance(event, AliasEvent) or getattr(event, "anchor", None) is not None:
            raise RuleYamlError("yaml_anchor", "Expand YAML anchors and aliases before import.", event.start_mark.line + 1)
    return yaml.load(source, Loader=UniqueKeyLoader)


def profile_issues(rule: Mapping) -> list[Diagnostic]:
    issues = []
    logsource = rule["logsource"]
    if logsource.get("product") != "windows" or logsource.get("category") != "process_creation" or logsource.get("service"):
        issues.append(Diagnostic(code="logsource", message="This profile requires product windows and category process_creation without a service override."))
    if rule.get("taxonomy", "sigma") != "sigma":
        issues.append(Diagnostic(code="taxonomy", message="This profile requires the default Sigma taxonomy."))

    detection = rule["detection"]
    if not isinstance(detection["condition"], str):
        issues.append(Diagnostic(code="condition_list", message="Use one condition string for the initial profile."))
    for label, selector in detection.items():
        if label in {"condition", "timeframe"}:
            continue
        selections = selector if isinstance(selector, list) else [selector]
        if not selections or not all(isinstance(part, dict) and part for part in selections):
            issues.append(Diagnostic(code="selector_shape", message=f"Selector {label!r} must use named fields."))
            continue
        for part in selections:
            for field, value in part.items():
                name, *modifier_list = field.split("|")
                modifiers = tuple(modifier_list)
                if not name or modifiers not in PROFILE_MODIFIERS:
                    issues.append(Diagnostic(code="modifier", message=f"Field {field!r} uses an unsupported field or modifier combination."))
                if value is None and not modifiers:
                    continue
                if modifiers == CONTAINS_ALL and (not isinstance(value, list) or len(value) < 2):
                    issues.append(Diagnostic(code="all_values", message=f"Field {field!r} requires a list of at least two strings."))
                    continue
                values = value if isinstance(value, list) else [value]
                if not values or not all(isinstance(item, str) for item in values):
                    issues.append(Diagnostic(code="field_value", message=f"Field {field!r} requires strings or an unmodified scalar null."))
    if "timeframe" in detection:
        issues.append(Diagnostic(code="timeframe", message="This profile evaluates a single process event without a timeframe."))
    return issues


def exceeds_condition_limit(document: Mapping) -> bool:
    detection = document.get("detection")
    if not isinstance(detection, dict):
        return False
    condition = detection.get("condition")
    conditions = condition if isinstance(condition, list) else [condition]
    return len(conditions) > 12 or any(
        isinstance(value, str) and (len(value) > 1024 or value.count("(") > 12)
        for value in conditions
    )


def validate_rule(source: str) -> Validation:
    return parse_and_validate(source)[1]


def parse_and_validate(source: str) -> tuple[object, Validation]:
    try:
        rule_dict = load_yaml(source)
    except RuleYamlError as exc:
        return None, invalid_yaml(exc.code, str(exc), exc.line)
    except yaml.YAMLError as exc:
        mark = getattr(exc, "problem_mark", None)
        problem = getattr(exc, "problem", None) or "Malformed YAML."
        return None, invalid_yaml("yaml_parse", problem, mark.line + 1 if mark else None)
    except (ValueError, OverflowError):
        return None, invalid_yaml("yaml_value", "A YAML scalar has an invalid value.", None)
    return rule_dict, validate_document(rule_dict)


def validate_document(rule_dict: object) -> Validation:
    result = Validation(status=Outcome.INVALID, yaml_check=Check.PASS, sigma_check=Check.FAIL, profile_check=Check.NOT_RUN)
    if not isinstance(rule_dict, dict):
        result.diagnostics = [Diagnostic(code="document_shape", message="Provide one Sigma rule as a YAML mapping.")]
        return result

    if isinstance(rule_dict.get("title"), str):
        result.title = rule_dict["title"]
    if "correlation" in rule_dict or "filter" in rule_dict or "action" in rule_dict:
        result.status = Outcome.EXCLUDED
        result.sigma_check = Check.NOT_RUN
        result.profile_check = Check.UNSUPPORTED
        result.diagnostics = [Diagnostic(code="rule_kind", message="Import a standalone detection rule. Correlation, filters, and collection actions are outside this profile.")]
        return result

    if not result.title or not result.title.strip():
        result.diagnostics = [Diagnostic(code="title_required", message="Provide a non-empty rule title.")]
        return result

    if exceeds_condition_limit(rule_dict):
        result.status = Outcome.EXCLUDED
        result.sigma_check = Check.NOT_RUN
        result.profile_check = Check.UNSUPPORTED
        result.diagnostics = [Diagnostic(code="condition_limit", message="This rule exceeds the condition complexity limit.")]
        return result

    try:
        sigma_rule = SigmaRule.from_dict(rule_dict)
        for condition in sigma_rule.detection.parsed_condition:
            _ = condition.parsed
    except (SigmaError, ValueError, TypeError, AttributeError, KeyError) as exc:
        message = str(exc).strip() or "The Sigma parser rejected this rule."
        result.diagnostics = [Diagnostic(code="sigma_parse", message=message[:500])]
        return result

    result.sigma_check = Check.PASS
    result.title = sigma_rule.title
    result.sigma_id = str(sigma_rule.id) if sigma_rule.id else None
    result.product = sigma_rule.logsource.product
    result.category = sigma_rule.logsource.category
    result.level = sigma_rule.level.name.lower() if sigma_rule.level else None
    condition = rule_dict["detection"]["condition"]
    result.condition = condition if isinstance(condition, str) else None
    result.diagnostics = profile_issues(rule_dict)
    result.profile_check = Check.UNSUPPORTED if result.diagnostics else Check.PASS
    result.status = Outcome.EXCLUDED if result.diagnostics else Outcome.ELIGIBLE
    return result


def invalid_yaml(code: str, message: str, line: int | None) -> Validation:
    return Validation(
        status=Outcome.INVALID, yaml_check=Check.FAIL,
        sigma_check=Check.NOT_RUN, profile_check=Check.NOT_RUN,
        diagnostics=[Diagnostic(code=code, message=message, line=line)],
    )
