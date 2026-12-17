"""Open SigmaAssure on Windows using the default or preview library."""

import argparse
import asyncio
import json
import os
from pathlib import Path
import socket
from urllib.request import ProxyHandler, build_opener
import webbrowser

import uvicorn


CODE = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"
LOCAL_HTTP = build_opener(ProxyHandler({}))


def workspace_ready(url: str) -> bool:
    try:
        with LOCAL_HTTP.open(url + "/api/health", timeout=0.5) as response:
            status = json.loads(response.read(1024))
    except (OSError, ValueError):
        return False
    return (
        isinstance(status, dict) and status.get("status") == "ok"
        and str(status.get("profile", "")).startswith("windows-process-creation-")
    )


def open_workspace(url: str) -> None:
    print(f"Opening {url}", flush=True)
    try:
        opened = webbrowser.open_new_tab(url)
    except (OSError, webbrowser.Error):
        opened = False
    if not opened:
        print(f"Open {url} in your browser.", flush=True)


class WorkspaceServer(uvicorn.Server):
    async def startup(self, sockets: list[socket.socket] | None = None) -> None:
        await super().startup(sockets)
        if self.started:
            url = f"http://{self.config.host}:{self.config.port}"
            await asyncio.to_thread(open_workspace, url)


def start(port: int) -> None:
    url = f"http://{HOST}:{port}"
    if workspace_ready(url):
        print("SigmaAssure is already running.")
        open_workspace(url)
        return

    try:
        listener = socket.create_server((HOST, port))
    except OSError as error:
        if workspace_ready(url):
            print("SigmaAssure is already running.")
            open_workspace(url)
            return
        raise RuntimeError(f"Port {port} is already in use or unavailable. Details: {error}") from error

    with listener:
        print("Starting SigmaAssure. Press Ctrl+C in this window to stop it.", flush=True)
        server = WorkspaceServer(uvicorn.Config("backend.main:app", host=HOST, port=port))
        server.run(sockets=[listener])
        if not server.started:
            raise RuntimeError("SigmaAssure could not finish startup. Review the server messages above.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace", nargs="?", type=str.lower, choices=("default", "preview"), default="default")
    mode = parser.parse_args().workspace
    if not (CODE / "frontend/dist/index.html").is_file():
        raise SystemExit("Build the frontend first. See the project README.")
    port = 8000
    if mode == "preview":
        database = CODE.parent / "data/sigmaassure-preview-8766.db"
        if not database.is_file():
            raise SystemExit("The preview library is missing. Open the default workspace instead.")
        os.environ["SIGMAASSURE_DB"] = str(database)
        port = 8766
    try:
        start(port)
    except (OSError, RuntimeError) as error:
        raise SystemExit(str(error)) from error


if __name__ == "__main__":
    main()
