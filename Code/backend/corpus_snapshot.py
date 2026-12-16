import hashlib
from functools import cache
from pathlib import Path

from pydantic import BaseModel, Field

from .models import SHA256, CorpusHashMismatch, CorpusSnapshotInfo, CorpusVerification

MANIFEST = Path(__file__).with_name("reference") / "sigmahq-windows-process-creation.json"


class SnapshotNotFound(LookupError):
    pass


class SnapshotCommitMismatch(ValueError):
    pass


class CorpusManifest(BaseModel):
    id: str
    name: str
    repository: str
    commit: str = Field(pattern=r"^[0-9a-f]{40}$")
    subtree: str
    git_tree: str = Field(pattern=r"^[0-9a-f]{40}$")
    files: dict[str, SHA256] = Field(min_length=1)


@cache
def pinned_snapshot() -> tuple[CorpusSnapshotInfo, dict[str, str]]:
    contents = MANIFEST.read_bytes()
    manifest = CorpusManifest.model_validate_json(contents)
    info = CorpusSnapshotInfo(
        **manifest.model_dump(exclude={"files"}),
        file_count=len(manifest.files), manifest_sha256=hashlib.sha256(contents).hexdigest(),
    )
    return info, manifest.files


def get_snapshot(snapshot_id: str) -> tuple[CorpusSnapshotInfo, dict[str, str]]:
    info, files = pinned_snapshot()
    if info.id != snapshot_id:
        raise SnapshotNotFound("That pinned SigmaHQ snapshot was not found.")
    return info, files


def verify_snapshot(snapshot_id: str, files: dict[str, str]) -> CorpusVerification:
    info, expected = get_snapshot(snapshot_id)
    missing = sorted(expected.keys() - files.keys())
    unexpected = sorted(files.keys() - expected.keys())
    changed = [
        CorpusHashMismatch(path=path, expected_sha256=expected[path], actual_sha256=files[path])
        for path in sorted(expected.keys() & files.keys()) if expected[path] != files[path]
    ]
    return CorpusVerification(
        snapshot=info, verified=not (missing or unexpected or changed),
        matching_files=len(expected) - len(missing) - len(changed),
        missing=missing, unexpected=unexpected, changed=changed,
    )
