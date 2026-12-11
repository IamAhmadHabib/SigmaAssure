"""Build the offline tag index from a verified MITRE Enterprise STIX bundle."""

import argparse
import hashlib
import json
import re
from pathlib import Path

CATALOG_PATH = Path(__file__).resolve().parents[1] / "backend" / "reference" / "enterprise-attack.json"
TECHNIQUE_ID = re.compile(r"T\d{4}(?:\.\d{3})?\Z", re.ASCII)
TACTIC_ID = re.compile(r"TA\d{4}\Z", re.ASCII)


def build_catalog(bundle: bytes, version: str, commit: str, expected_sha256: str) -> dict:
    digest = hashlib.sha256(bundle).hexdigest()
    if digest != expected_sha256:
        raise ValueError(f"Expected upstream SHA-256 {expected_sha256}, got {digest}.")

    objects = json.loads(bundle)["objects"]
    collection = next(item for item in objects if item["type"] == "x-mitre-collection")
    if collection["name"] != "Enterprise ATT&CK" or collection["x_mitre_version"] != version:
        raise ValueError("The bundle does not contain the requested Enterprise ATT&CK version.")

    entries = {}
    for item in objects:
        if item["type"] not in {"attack-pattern", "x-mitre-tactic"}:
            continue
        external_id = next(
            ref["external_id"] for ref in item["external_references"]
            if ref["source_name"] == "mitre-attack"
        )
        if item["type"] == "attack-pattern" and TECHNIQUE_ID.fullmatch(external_id):
            key = external_id.lower()
            kind = "subtechnique" if "." in key else "technique"
        elif item["type"] == "x-mitre-tactic" and TACTIC_ID.fullmatch(external_id):
            key = item["x_mitre_shortname"]
            kind = "tactic"
        else:
            raise ValueError(f"Unexpected Enterprise ATT&CK identifier {external_id}.")

        if key in entries:
            raise ValueError(f"Duplicate catalog entry {key}.")
        state = "revoked" if item.get("revoked") else "deprecated" if item.get("x_mitre_deprecated") else "active"
        entries[key] = {"kind": kind, "name": item["name"], "state": state}

    if not entries:
        raise ValueError("No ATT&CK technique or tactic entries found.")
    return {"version": version, "source_commit": commit, "source_sha256": digest, "entries": entries}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--version", required=True)
    parser.add_argument("--commit", required=True, help="Git commit of the release bundle")
    parser.add_argument("--sha256", required=True, help="Known hash of the release bundle")
    args = parser.parse_args()
    catalog = build_catalog(args.bundle.read_bytes(), args.version, args.commit, args.sha256.lower())
    CATALOG_PATH.parent.mkdir(exist_ok=True)
    CATALOG_PATH.write_text(json.dumps(catalog, indent=2, sort_keys=True, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
