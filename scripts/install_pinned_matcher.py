"""Install the verified Chainsaw release for M01 on a Windows x64 host."""

import argparse
import hashlib
import io
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen
from zipfile import ZipFile

from backend.matcher import DEFAULT_EXECUTABLE, PINNED_BINARY_SHA256, PINNED_VERSION, PinnedMatcher

ASSET = "chainsaw_x86_64-pc-windows-msvc.zip"
RELEASE_URL = f"https://github.com/WithSecureOpenSource/chainsaw/releases/download/v{PINNED_VERSION}/{ASSET}"
ARCHIVE_SHA256 = "f47a724ea61547056a0128f201d160c0c4a81c02c481c80bd3c138669c44989a"
ARCHIVE_LIMIT = 5 * 1024 * 1024


def install(archive_path: Path | None) -> None:
    if PinnedMatcher(DEFAULT_EXECUTABLE).availability().available:
        print(f"Chainsaw {PINNED_VERSION} is already verified at {DEFAULT_EXECUTABLE}.")
        return
    if archive_path is None:
        request = Request(RELEASE_URL, headers={"User-Agent": "SigmaAssure-matcher-installer"})
        with urlopen(request, timeout=30) as source:
            archive_bytes = source.read(ARCHIVE_LIMIT + 1)
    else:
        with archive_path.open("rb") as source:
            archive_bytes = source.read(ARCHIVE_LIMIT + 1)
    if hashlib.sha256(archive_bytes).hexdigest() != ARCHIVE_SHA256:
        raise SystemExit("The Chainsaw archive does not match the published SHA-256.")
    with ZipFile(io.BytesIO(archive_bytes)) as archive:
        binary = archive.read("chainsaw/chainsaw.exe")
    if hashlib.sha256(binary).hexdigest() != PINNED_BINARY_SHA256:
        raise SystemExit("The extracted executable does not match the pinned SHA-256.")
    DEFAULT_EXECUTABLE.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=DEFAULT_EXECUTABLE.parent, suffix=".install", delete=False) as staged:
        staged_path = Path(staged.name)
        staged.write(binary)
    try:
        staged_path.replace(DEFAULT_EXECUTABLE)
    finally:
        staged_path.unlink(missing_ok=True)
    print(f"Verified Chainsaw {PINNED_VERSION} at {DEFAULT_EXECUTABLE}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Verified release ZIP for an offline installation")
    install(parser.parse_args().archive)
