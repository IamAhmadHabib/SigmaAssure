"""Present three recorded SDS examples using temporary local database copies."""

import argparse
from contextlib import ExitStack, closing
from pathlib import Path
import socket
import sqlite3
import tempfile
import threading
import time
from urllib.request import ProxyHandler, build_opener
import webbrowser

import uvicorn

from backend.main import create_app


CODE = Path(__file__).resolve().parents[1]
SNAPSHOTS = CODE.parent / "data" / "sds-final"
# Each exhibit is a separate saved workspace, with its own revision or run IDs.
EXHIBITS = (
    ("Rule Studio", "dbsig.db", "studio", "rules",
     "SELECT rule_id FROM rule_revisions v JOIN rules r ON r.id = v.rule_id "
     "WHERE r.deleted_at IS NULL AND v.number = 2 AND v.title = 'Xwizard.EXE Execution From Non-Default Location'"),
    ("Synthetic lab report", "dbm03.db", "lab", "lab-runs",
     "SELECT run_id FROM lab_runs WHERE evtx IS NOT NULL"),
    ("Synthetic event comparison", "dbm09.db", "runs", "detection-runs",
     "SELECT run_id FROM detection_run_revisions GROUP BY run_id HAVING count(*)=2"),
)


def run(check: bool) -> None:
    if not (CODE / "frontend/dist/index.html").is_file():
        raise RuntimeError("Build the frontend first. See the project README.")
    if any(not (SNAPSHOTS / row[1]).is_file() for row in EXHIBITS):
        raise RuntimeError(f"The three local SDS snapshots are required in {SNAPSHOTS}.")

    http = build_opener(ProxyHandler({}))
    pages = []
    with tempfile.TemporaryDirectory(prefix="SigmaAssure-SDS-") as tmp, ExitStack() as stack:
        for label, filename, view, api, query in EXHIBITS:
            source = (SNAPSHOTS / filename).as_uri() + "?mode=ro"
            target = Path(tmp) / filename
            with closing(sqlite3.connect(source, uri=True)) as src, closing(sqlite3.connect(target)) as dst:
                src.backup(dst)
                matches = dst.execute(query).fetchall()
                if len(matches) != 1:
                    raise RuntimeError(f"Expected one recorded example in {filename}.")
                record = matches[0][0]

            listener = stack.enter_context(socket.socket())
            listener.bind(("127.0.0.1", 0))
            url = f"http://127.0.0.1:{listener.getsockname()[1]}"
            server = uvicorn.Server(uvicorn.Config(create_app(target), log_level="warning"))
            worker = threading.Thread(target=server.run, kwargs={"sockets": [listener]})
            worker.start()
            stack.callback(worker.join)
            stack.callback(setattr, server, "should_exit", True)
            deadline = time.monotonic() + 25
            while not server.started:
                if not worker.is_alive() or time.monotonic() >= deadline:
                    raise RuntimeError(f"Could not start {label}.")
                time.sleep(0.05)
            for route in ("/", "/api/health", f"/api/{api}/{record}"):
                with http.open(url + route, timeout=10) as response:
                    if response.status != 200 or not response.read():
                        raise RuntimeError(f"Could not load {label} at {route}.")
            pages.append(f"{url}/#{view}/{record}")
            print(f"{label}  {pages[-1]}", flush=True)

        if not check:
            print("Recorded workspaces. Changes to the temporary copies expire on exit.")
            for page in pages:
                webbrowser.open_new_tab(page)
            input("Press Enter here to close all three servers. ")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check all three examples without opening a browser.")
    try:
        run(parser.parse_args().check)
    except (KeyboardInterrupt, EOFError):
        pass
    except (OSError, RuntimeError, sqlite3.Error) as error:
        raise SystemExit(str(error)) from error
