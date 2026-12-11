"""Build the checked-in M01 manifest from an official SigmaHQ archive and Git tree."""

import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile

SUBTREE = "rules/windows/process_creation"
MANIFEST = Path(__file__).resolve().parents[1] / "backend/reference/sigmahq-windows-process-creation.json"


def build_manifest(archive_path: Path, tree_path: Path, commit: str) -> dict:
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Provide a full lowercase Git commit.")
    tree = json.loads(tree_path.read_text(encoding="utf-8-sig"))
    if tree["truncated"]:
        raise ValueError("GitHub returned an incomplete tree.")
    entries = tree["files"]
    subtree = next(row for row in entries if row["path"] == SUBTREE and row["type"] == "tree")
    prefix = f"sigma-{commit}/{SUBTREE}/"
    expected = {
        row["path"].removeprefix(f"{SUBTREE}/"): row for row in entries
        if row["path"].startswith(f"{SUBTREE}/") and row["type"] == "blob"
        and row["path"].lower().endswith((".yml", ".yaml"))
    }
    if not expected:
        raise ValueError("The Git tree has no YAML files under the selected subtree.")
    hashes = {}
    with ZipFile(archive_path) as archive:
        files = [name.removeprefix(prefix) for name in archive.namelist()
                 if name.startswith(prefix) and name.lower().endswith((".yml", ".yaml"))]
        if set(files) != expected.keys() or len(files) != len(expected):
            raise ValueError("The archive and Git tree have different YAML inventories.")
        for path, row in sorted(expected.items()):
            contents = archive.read(prefix + path)
            git_blob = hashlib.sha1(f"blob {len(contents)}\0".encode("ascii") + contents).hexdigest()
            if len(contents) != row["size"] or git_blob != row["sha"]:
                raise ValueError(f"Archive bytes differ from the Git blob for {path}.")
            hashes[path] = hashlib.sha256(contents).hexdigest()
    return {
        "id": "sigmahq-windows-process-creation",
        "name": "SigmaHQ Windows process creation",
        "repository": "SigmaHQ/sigma",
        "commit": commit,
        "subtree": SUBTREE,
        "git_tree": subtree["sha"],
        "files": hashes,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("tree", type=Path, help="GitHub recursive tree with truncated and files fields")
    parser.add_argument("commit")
    parser.add_argument("--output", type=Path, default=MANIFEST)
    args = parser.parse_args()
    manifest = build_manifest(args.archive, args.tree, args.commit)
    args.output.write_bytes((json.dumps(manifest, indent=2) + "\n").encode("utf-8"))
    print(f"Verified {len(manifest['files'])} files against Git tree {manifest['git_tree']}.")
