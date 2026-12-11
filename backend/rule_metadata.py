import re

import yaml

from .models import CorpusMetadata, RuleDisplayMetadata
from .validation import load_yaml

ATTACK_TAG = re.compile(r"attack\.[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\Z")


def build_display_metadata(platform: object, status: object, tags: object) -> RuleDisplayMetadata:
    def label(value: object) -> str | None:
        if isinstance(value, str):
            normalized = value.strip().lower()
            if 0 < len(normalized) <= 64 and normalized.isprintable():
                return normalized
        return None

    attack_tags = []
    if isinstance(tags, list):
        for tag in tags:
            if isinstance(tag, str):
                normalized = tag.strip().lower()
                if len(normalized) <= 80 and ATTACK_TAG.fullmatch(normalized):
                    attack_tags.append(normalized)
    return RuleDisplayMetadata(
        platform=label(platform), sigma_status=label(status), attack_tags=list(dict.fromkeys(attack_tags)),
    )


def display_from_corpus(metadata: CorpusMetadata) -> RuleDisplayMetadata:
    return build_display_metadata(metadata.logsource.get("product"), metadata.rule_status, metadata.tags)


def display_from_source(source: str) -> RuleDisplayMetadata:
    try:
        document = load_yaml(source)
    except (ValueError, OverflowError, yaml.YAMLError):
        return RuleDisplayMetadata()
    if not isinstance(document, dict):
        return RuleDisplayMetadata()
    logsource = document.get("logsource")
    platform = logsource.get("product") if isinstance(logsource, dict) else None
    return build_display_metadata(platform, document.get("status"), document.get("tags"))
