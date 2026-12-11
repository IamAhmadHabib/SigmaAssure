import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from .models import MAX_YAML_BYTES, PROFILE_VERSION, ImportedRule, Outcome, RuleDetail, RuleInput, RulePage, Validation
from .store import RuleStore
from .validation import validate_rule

ROOT = Path(__file__).resolve().parents[1]
MAX_REQUEST_BYTES = MAX_YAML_BYTES * 6 + 4096
RULE_BODY = {"requestBody": {"required": True, "content": {"application/json": {"schema": RuleInput.model_json_schema()}}}}


async def read_rule(request: Request) -> RuleInput:
    content_type = request.headers.get("content-type", "").split(";", 1)[0].lower()
    if content_type != "application/json":
        raise HTTPException(status_code=415, detail="Send rule content as application/json.")
    buffer = bytearray()
    async for chunk in request.stream():
        if len(buffer) + len(chunk) > MAX_REQUEST_BYTES:
            raise HTTPException(status_code=413, detail="The rule upload exceeds the request limit.")
        buffer.extend(chunk)
    try:
        return RuleInput.model_validate_json(buffer)
    except ValidationError as exc:
        issues = [{"loc": ["body", *error["loc"]], "msg": error["msg"], "type": error["type"]}
                  for error in exc.errors(include_input=False)]
        raise HTTPException(status_code=422, detail=issues) from exc


Input = Annotated[RuleInput, Depends(read_rule)]


def create_app(database_path: Path | None = None, *, serve_frontend: bool = True) -> FastAPI:
    path = database_path or Path(os.environ.get("SIGMAASSURE_DB", str(ROOT / "data" / "sigmaassure.db")))
    store = RuleStore(path)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        store.initialize()
        yield

    app = FastAPI(title="SigmaAssure", version="0.1.0", lifespan=lifespan)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "profile": PROFILE_VERSION}

    @app.post("/api/rules/validate", openapi_extra=RULE_BODY)
    def preview_rule(payload: Input) -> Validation:
        return validate_rule(payload.yaml)

    @app.post("/api/rules", status_code=201, openapi_extra=RULE_BODY, responses={200: {"description": "Identical filename and content already recorded"}})
    def import_rule(payload: Input, response: Response) -> ImportedRule:
        result = store.import_rule(payload, validate_rule(payload.yaml))
        response.status_code = 201 if result.created else 200
        return result

    @app.get("/api/rules")
    def list_rules(
        q: Annotated[str, Query(max_length=180)] = "",
        status: Outcome | None = None,
        limit: Annotated[int, Query(ge=1, le=100)] = 30,
        offset: Annotated[int, Query(ge=0)] = 0,
    ) -> RulePage:
        return store.list_rules(q.strip(), status, limit, offset)

    @app.get("/api/rules/{rule_id}")
    def get_rule(rule_id: UUID) -> RuleDetail:
        rule = store.lookup(str(rule_id))
        if rule is None:
            raise HTTPException(status_code=404, detail="That rule was not found.")
        return rule

    static_dir = ROOT / "frontend" / "dist"
    if serve_frontend and (static_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")

    return app


app = create_app()
