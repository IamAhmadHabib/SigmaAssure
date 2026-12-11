from pathlib import PurePath
from typing import Literal
from uuid import UUID

import yaml
from pydantic import BaseModel, Field, ValidationError
from sigma.conditions import ConditionAND, ConditionIdentifier, ConditionNOT, ConditionOR, ConditionSelector
from sigma.exceptions import SigmaError
from sigma.rule import SigmaRule

from .models import Check, NewRuleInput, Outcome, RuleDetail
from .validation import load_yaml


class LogicNode(BaseModel):
    kind: Literal["and", "or", "not", "selector", "quantifier"]
    label: str
    children: list["LogicNode"] = Field(default_factory=list)


class LogicSelector(BaseModel):
    name: str
    alternatives: list[dict[str, str | list[str] | None]]


class RuleLogic(BaseModel):
    condition: str | None = None
    tree: LogicNode | None = None
    selectors: list[LogicSelector] = Field(default_factory=list)
    reason: str | None = None


def duplicate_input(rule: RuleDetail, request_id: UUID) -> NewRuleInput:
    if rule.validation.yaml_check != Check.PASS or rule.validation.sigma_check != Check.PASS:
        raise ValueError("Fix the YAML and Sigma errors before duplicating this revision.")
    try:
        document = load_yaml(rule.yaml)
    except (ValueError, yaml.YAMLError) as exc:
        raise ValueError("The saved source could not be read as Sigma YAML.") from exc
    if not isinstance(document, dict) or not isinstance(document.get("title"), str):
        raise ValueError("The selected revision needs a Sigma title.")
    if str(request_id) == rule.validation.sigma_id:
        raise ValueError("Use a new identifier for this copy.")

    document["id"] = str(request_id)
    document["title"] = document["title"][:240].rstrip() + " (copy)"
    source = yaml.safe_dump(document, sort_keys=False, allow_unicode=True, width=100)
    filename = PurePath(rule.filename).stem[:170] + "-copy.yml"
    try:
        return NewRuleInput(filename=filename, yaml=source, request_id=request_id)
    except ValidationError as exc:
        raise ValueError("The duplicated rule exceeds the saved source limits.") from exc


def describe_logic(rule: RuleDetail) -> RuleLogic:
    condition = rule.validation.condition
    if rule.validation.status != Outcome.ELIGIBLE:
        return RuleLogic(condition=condition, reason="Condition view requires a profile-ready revision.")

    try:
        document = load_yaml(rule.yaml)
        sigma = SigmaRule.from_dict(document)
        parsed = sigma.detection.parsed_condition[0].parse(postprocess=False)
        tree = to_view(parsed, sigma)
        selectors = [
            LogicSelector(name=name, alternatives=value if isinstance(value, list) else [value])
            for name, value in document["detection"].items()
            if name != "condition"
        ]
    except (SigmaError, ValueError, yaml.YAMLError, TypeError, KeyError, IndexError, AttributeError):
        return RuleLogic(condition=condition, reason="This saved condition could not be displayed.")

    return RuleLogic(condition=condition, tree=tree, selectors=selectors)


def to_view(node: object, sigma: SigmaRule) -> LogicNode:
    if isinstance(node, ConditionIdentifier):
        return LogicNode(kind="selector", label=node.identifier)
    if isinstance(node, ConditionSelector):
        return LogicNode(kind="quantifier", label=f"{node.args[0]} of {node.pattern}",
                         children=[to_view(child, sigma)
                                   for child in node.resolve_referenced_detections(sigma.detection)])
    if isinstance(node, (ConditionAND, ConditionOR, ConditionNOT)):
        kinds = {ConditionAND: "and", ConditionOR: "or", ConditionNOT: "not"}
        kind = kinds[type(node)]
        return LogicNode(kind=kind, label=kind.upper(), children=[to_view(child, sigma) for child in node.args])
    raise ValueError("Unsupported condition node")
