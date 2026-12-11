"""Validate the SigmaAssure vault and report undocumented source changes.

Run from any directory. The checks use only the Python standard library.
"""
from __future__ import annotations

import argparse
from collections import Counter
from datetime import date
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree
from zipfile import BadZipFile, ZipFile

VAULT_NAME = "Project-Knowledge-Base"
HOME = "00 - Index/Home.md"
CURRENT_SRS = "SigmaAssure Final SRS.docx"
LOCAL_DOCUMENTS = {
    CURRENT_SRS, "SigmaAssure Final Scope.docx",
    "Baseline-Documents/SigmaAssure Scope v1.0.docx",
    "Baseline-Documents/SigmaAssure SRS v1.2.docx",
}
REQUIRED = {
    HOME, "00 - Index/Knowledge Base Map.md", "09 - Project Memory/Current Project State.md",
    "09 - Project Memory/Session Handover.md", "09 - Project Memory/Pending Tasks.md",
    "09 - Project Memory/Changelog.md", "08 - Decisions/Architecture Decision Records.md",
}
FRESH = {"Current Project State", "Session Handover"}
STATES = {
    "approved", "current", "proposed", "planned", "in-progress",
    "implemented", "tested", "deprecated", "rejected",
}
WIKI = re.compile(r"(?<!\\)\[\[([^\]\n]+)\]\]")
MARKDOWN = re.compile(
    r"(?<!\\)\[[^\]\n]*\]\(\s*(?:<([^>\n]+)>|([^\s)]+))"
    r"(?:\s+['\"][^)\n]*['\"])?\s*\)",
)
LINK_REF = re.compile(r"(?m)^[ ]{0,3}\[[^\]\n]+\]:\s*(?:<([^>\n]+)>|(\S+))")
COMMENT = re.compile(r"<!--.*?-->", re.DOTALL)
INLINE_CODE = re.compile(r"(?P<ticks>\x60+)(?:(?!(?P=ticks))[^\n])*?(?P=ticks)")
HEADING = re.compile(r"(?m)^ {0,3}#{1,6}\s+(.+?)\s*$")
BLOCK = re.compile(r"(?m)(?:^|\s)\^([A-Za-z0-9-]+)\s*$")
FENCE = re.compile(r"^\s*(\x60{3,}|~{3,})(.*)$")
KEY = re.compile(r"^([a-z][a-z0-9-]*):\s*(.*?)\s*$")
CODE_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".css", ".sql", ".ps1", ".sh",
    ".rs", ".go", ".yaml", ".yml", ".toml", ".json", ".ini",
}
CONTRACT_DOCS = {
    "Current Project State", "Session Handover", "Changelog",
}


def frontmatter(text: str) -> tuple[date | None, str, list[str]]:
    lines = text.splitlines(keepends=True)
    if not lines or lines[0].strip() != "---":
        return None, text, ["missing YAML frontmatter"]
    end = next((i for i, value in enumerate(lines[1:], 1) if value.strip() == "---"), None)
    if end is None:
        return None, text, ["unterminated YAML frontmatter"]
    fields: dict[str, str] = {}
    tags = []
    errors = []
    current = ""
    for line in lines[1:end]:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if item := KEY.fullmatch(line.rstrip()):
            current, value = item.groups()
            if current in fields:
                errors.append(f"duplicate frontmatter key {current}")
            fields[current] = value.strip("'\"")
        elif current == "tags" and re.fullmatch(r"  - [\w/-]+", line.rstrip()):
            tags.append(line.strip()[2:])
        else:
            errors.append(f"unsupported frontmatter line {line.strip()!r}")
    if fields.get("status") not in STATES:
        errors.append("status must be one of " + ", ".join(sorted(STATES)))
    if fields.get("tags", "missing") or "sigmaassure" not in tags:
        errors.append("tags must be a block list containing sigmaassure")
    raw_date = fields.get("last-updated", "")
    updated = None
    try:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw_date):
            raise ValueError
        updated = date.fromisoformat(raw_date)
    except ValueError:
        errors.append("last-updated must be a valid YYYY-MM-DD date")
    return updated, "".join(lines[end + 1:]), errors


def active_markdown(body: str) -> str:
    """Remove literal examples and comments before resolving links."""
    marker = ""
    active_lines = []
    for line in COMMENT.sub("", body).splitlines():
        match = FENCE.match(line)
        if marker:
            if match and match[1].startswith(marker) and not match[2].strip():
                marker = ""
        elif match:
            marker = match[1]
        else:
            active_lines.append(INLINE_CODE.sub("", line))
    return "\n".join(active_lines)


def slug(heading: str) -> str:
    heading = re.sub(r"[\x60*_]", "", heading).casefold()
    return re.sub(r"[^\w -]", "", heading).replace(" ", "-")


def anchors(text: str) -> tuple[set[str], set[str]]:
    headings = set()
    counts: Counter[str] = Counter()
    for heading in HEADING.findall(text):
        heading = re.sub(r" +#+$", "", heading).strip()
        base = slug(heading)
        collision = counts[base]
        counts[base] += 1
        headings.update({heading.casefold(), base if collision == 0 else f"{base}-{collision}"})
    return headings, set(BLOCK.findall(text))


def note_targets(
    vault: Path, repo: Path, freshness_days: int, today: date, *, allow_missing_local_documents: bool = False,
) -> tuple[int, list[str], list[str]]:
    notes = {p.resolve(): p for p in sorted(vault.rglob("*.md"))}
    by_name: dict[str, list[Path]] = {}
    body_for = {}
    headings_for = {}
    graph = {p: set() for p in notes}
    errors = []
    warnings = []
    for rel in sorted(REQUIRED):
        if (vault / rel).resolve() not in notes:
            errors.append(f"Required note missing: {rel}")
    if not (repo / "AGENTS.md").is_file():
        errors.append("Missing canonical root AGENTS.md")

    for path, source in notes.items():
        if not path.is_relative_to(vault):
            errors.append(f"Note resolves outside the vault: {source.relative_to(vault)}")
            continue
        by_name.setdefault(path.stem.casefold(), []).append(path)
        try:
            raw = path.read_text(encoding="utf-8-sig")
        except (UnicodeError, OSError) as exc:
            errors.append(f"{source.relative_to(vault)}: {exc}")
            continue
        updated, markdown, metadata_errors = frontmatter(raw)
        for message in metadata_errors:
            errors.append(f"{source.relative_to(vault)}: {message}")
        if updated:
            age = (today - updated).days
            if age > freshness_days and path.stem in FRESH:
                warnings.append(f"{path.stem} last updated {age} days ago")
            if age < -1:
                warnings.append(f"{path.stem} has a future last-updated date: {updated}")
        body_for[path] = active_markdown(markdown)
        headings_for[path] = anchors(body_for[path])

    for title, matches in by_name.items():
        if len(matches) != 1:
            errors.append(f"Ambiguous Obsidian note title {title!r}: " + ", ".join(
                str(p.relative_to(vault)) for p in matches
            ))

    def register(source: Path, target: Path, fragment: str, link: str) -> None:
        label = f"{source.relative_to(vault)}: {link}"
        if not target.is_relative_to(repo):
            errors.append(f"Broken or external local target in {label}")
            return
        if not target.is_file():
            relative_target = target.relative_to(repo).as_posix()
            if allow_missing_local_documents and relative_target in LOCAL_DOCUMENTS and not target.exists():
                return
            errors.append(f"Broken or external local target in {label}")
            return
        if target not in notes:
            if target.suffix.casefold() == ".md" and fragment:
                known = anchors(active_markdown(target.read_text(encoding="utf-8-sig")))
            else:
                return
        else:
            if target != source:
                graph[source].add(target)
            known = headings_for.get(target, (set(), set()))
        if fragment:
            head, blocks = known
            if fragment.startswith("^"):
                valid = fragment[1:] in blocks
            else:
                valid = fragment.casefold() in head or slug(fragment) in head
            if not valid:
                errors.append(f"Missing heading or block in {label}")

    for source, body in body_for.items():
        for wiki in WIKI.findall(body):
            address, _, fragment = wiki.split("|", 1)[0].strip().partition("#")
            address = address.strip()
            if not address:
                resolved = source
            elif "/" in address:
                relative = Path(address.lstrip("/"))
                if relative.suffix == "":
                    relative = relative.with_suffix(".md")
                resolved = (vault / relative).resolve()
                if not resolved.is_relative_to(vault):
                    errors.append(f"{source.relative_to(vault)}: WikiLink leaves the vault [[{wiki}]]")
                    continue
            else:
                matches = by_name.get(Path(address).stem.casefold(), [])
                direct = (vault / address).resolve()
                if len(matches) == 1 and Path(address).suffix in ("", ".md"):
                    resolved = matches[0]
                elif Path(address).suffix != ".md" and direct.is_file():
                    resolved = direct
                else:
                    errors.append(f"{source.relative_to(vault)}: unresolved WikiLink [[{wiki}]]")
                    continue
            register(source, resolved, unquote(fragment), f"[[{wiki}]]")

        for angle, bare in MARKDOWN.findall(body) + LINK_REF.findall(body):
            link = angle or bare
            try:
                address = urlsplit(link)
            except ValueError:
                errors.append(f"{source.relative_to(vault)}: malformed link {link!r}")
                continue
            if address.scheme or address.netloc:
                continue
            relative = unquote(address.path)
            resolved = (source.parent / relative).resolve() if relative else source
            if relative.startswith("/"):
                resolved = (vault / relative.lstrip("/")).resolve()
            if not resolved.is_file() and not resolved.suffix:
                resolved = resolved.with_suffix(".md")
            register(source, resolved, unquote(address.fragment), link)

    incoming = {p: 0 for p in notes}
    for neighbors in graph.values():
        for node in neighbors:
            incoming[node] += 1
    start = (vault / HOME).resolve()
    queue = [start] if start in graph else []
    reachable = set()
    while queue:
        node = queue.pop()
        if node not in reachable:
            reachable.add(node)
            queue.extend(graph[node] - reachable)
    for p in sorted(notes):
        if p == start or not p.is_relative_to(vault):
            continue
        if not incoming[p]:
            errors.append(f"Orphan note (no inbound note link): {p.relative_to(vault)}")
        if not graph[p]:
            errors.append(f"Orphan note (no outbound note link): {p.relative_to(vault)}")
        if p not in reachable:
            errors.append(f"Note unreachable from Home: {p.relative_to(vault)}")
    return len(notes), errors, warnings



def requirements_errors(repo: Path, vault: Path) -> list[str]:
    """Keep extension IDs listed in the vault aligned with the SRS tables."""
    try:
        with ZipFile(repo / CURRENT_SRS) as package:
            word = ElementTree.fromstring(package.read("word/document.xml"))
    except (OSError, BadZipFile, KeyError, ElementTree.ParseError) as exc:
        return [f"Could not read the current SRS: {exc}"]
    ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    records = set()
    for row in word.iter(ns + "tr"):
        cells = ["".join(t.text or "" for t in c.iter(ns + "t")) for c in row.findall(ns + "tc")]
        if not cells:
            continue
        records.add(cells[0].strip())
        if len(cells) > 1 and cells[0].strip() in ("Identifier", "Use Case ID / name"):
            if identifier := re.match(r"[\w.-]+", cells[1].strip()):
                records.add(identifier[0])
    specs = (
        ("02 - Requirements/Functional Requirements.md", r"FR-EX\.\d+"),
        ("02 - Requirements/Non-Functional Requirements.md", r"EXT-Q\d+"),
        ("02 - Requirements/Use Cases.md", r"UC-(?:1[4-9]|[2-9]\d)"),
        ("07 - Testing/Test Cases.md", r"VT-(?:2[2-9]|[3-9]\d)"),
    )
    errors = []
    for relative, pattern in specs:
        note = vault / relative
        if not note.is_file():
            errors.append(f"Missing requirement trace note: {relative}")
            continue
        ids = set(re.findall(r"(?m)^\|\s*(" + pattern + r")\s*\|", note.read_text(encoding="utf-8-sig")))
        baseline = {record for record in records if re.fullmatch(pattern, record)}
        if not ids or not baseline:
            errors.append(f"Missing extension IDs in the SRS or {relative}")
        for identifier in sorted(ids ^ baseline):
            absent = "current SRS" if identifier in ids else relative
            errors.append(f"Extension identifier {identifier} missing in {absent}")
    return errors


def changed_paths(repo: Path, base: str | None, staged: bool) -> list[str]:
    if staged:
        selection = ["--cached"]
    else:
        check = subprocess.run(
            ["git", "rev-parse", "--verify", "--end-of-options", f"{base}^{{commit}}"],
            cwd=repo, capture_output=True, text=True, check=True,
        )
        selection = [check.stdout.strip(), "HEAD"]
    result = subprocess.run(
        ["git", "diff", "--name-only", "--no-renames", "-z", *selection, "--"],
        cwd=repo, capture_output=True, check=True,
    )
    return [path for path in result.stdout.decode("utf-8").split("\0") if path]


def source_change_warnings(paths: list[str]) -> list[str]:
    source = [
        p for p in map(PurePosixPath, paths)
        if p.parts[0] not in (VAULT_NAME, ".github", "Baseline-Documents", ".agent", ".cursor")
        and p.suffix.casefold() in CODE_EXTENSIONS
        and p.as_posix() not in ("scripts/validate_knowledge_base.py", "scripts/test_knowledge_base.py")
    ]
    if not source:
        return []
    doc_names = {
        p.stem for p in map(PurePosixPath, paths)
        if p.parts[0] == VAULT_NAME and p.suffix.casefold() == ".md"
    }
    warnings = []
    if not doc_names.difference(CONTRACT_DOCS | {"Progress Log", "Pending Tasks"}):
        warnings.append("Source changes have no matching technical knowledge base note in this diff")
    for name in sorted(CONTRACT_DOCS - doc_names):
        warnings.append(f"Source changes need review for {name}")
    return warnings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    comparison = parser.add_mutually_exclusive_group()
    comparison.add_argument("--base", help="compare HEAD to a Git commit")
    comparison.add_argument("--staged", action="store_true", help="inspect staged paths")
    parser.add_argument("--freshness-days", type=int, default=30)
    parser.add_argument(
        "--allow-missing-local-documents", action="store_true",
        help="allow a repository checkout without the institutional Word originals",
    )
    args = parser.parse_args()
    if args.freshness_days < 1:
        parser.error("--freshness-days must be positive")
    repo = args.root.resolve()
    vault = (repo / VAULT_NAME).resolve()
    count, errors, warnings = note_targets(
        vault, repo, args.freshness_days, date.today(),
        allow_missing_local_documents=args.allow_missing_local_documents,
    )
    if args.allow_missing_local_documents and not (repo / CURRENT_SRS).exists():
        print("SRS identifier comparison skipped because the local Word original is absent.")
    else:
        errors += requirements_errors(repo, vault)
    if args.base or args.staged:
        try:
            warnings += source_change_warnings(changed_paths(repo, args.base, args.staged))
        except (OSError, subprocess.CalledProcessError, UnicodeError):
            warnings.append("Git change comparison unavailable. Graph and metadata checks still ran.")
    for message in errors:
        print(f"ERROR: {message}", file=sys.stderr)
    for message in warnings:
        print(f"WARNING: {message}", file=sys.stderr)
    print(f"Checked {count} knowledge base notes. {len(errors)} errors, {len(warnings)} warnings.")
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
