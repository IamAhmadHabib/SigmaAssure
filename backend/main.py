import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, TypeVar
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Path as PathParam, Query, Request, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from .models import (
    MAX_YAML_BYTES, PROFILE_VERSION, Check, NewRuleInput, Outcome, RevisionInput, RevisionPage,
    RuleDetail, RuleInput, RulePage, RuleWrite, Validation,
)
from .replay import DEMO_RULES, ReplayDemo, ReplayRun, demo_revision, demo_setup, fixture_dataset, replay, saved_revision_source
from .store import RevisionConflict, RuleNotFound, RuleStore
from .validation import validate_rule

ROOT = Path(__file__).resolve().parents[1]
MAX_REQUEST_BYTES = MAX_YAML_BYTES * 6 + 4096
Payload = TypeVar("Payload", bound=RuleInput)


def json_body(model: type[RuleInput]) -> dict:
    return {"requestBody": {"required": True, "content": {"application/json": {"schema": model.model_json_schema()}}}}


async def read_payload(request: Request, model: type[Payload]) -> Payload:
    content_type = request.headers.get("content-type", "").split(";", 1)[0].lower()
    if content_type != "application/json":
        raise HTTPException(status_code=415, detail="Send rule content as application/json.")
    buffer = bytearray()
    async for chunk in request.stream():
        if len(buffer) + len(chunk) > MAX_REQUEST_BYTES:
            raise HTTPException(status_code=413, detail="The rule upload exceeds the request limit.")
        buffer.extend(chunk)
    try:
        return model.model_validate_json(buffer)
    except ValidationError as exc:
        issues = [
            {"loc": ["body", *error["loc"]], "msg": error["msg"], "type": error["type"]}
            for error in exc.errors(include_input=False)
        ]
        raise HTTPException(status_code=422, detail=issues) from exc


async def read_rule(request: Request) -> RuleInput:
    return await read_payload(request, RuleInput)


async def read_new_rule(request: Request) -> NewRuleInput:
    return await read_payload(request, NewRuleInput)


async def read_revision(request: Request) -> RevisionInput:
    return await read_payload(request, RevisionInput)


def validate_save(payload: RuleInput) -> Validation:
    validation = validate_rule(payload.yaml)
    if validation.yaml_check != Check.PASS or validation.sigma_check != Check.PASS:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Resolve the YAML and Sigma errors before saving.",
                "validation": validation.model_dump(mode="json"),
            },
        )
    return validation


Input = Annotated[RuleInput, Depends(read_rule)]
AuthoredInput = Annotated[NewRuleInput, Depends(read_new_rule)]
EditInput = Annotated[RevisionInput, Depends(read_revision)]


def create_app(database_path: Path | None = None, *, serve_frontend: bool = True) -> FastAPI:
    path = database_path or Path(os.environ.get("SIGMAASSURE_DB", str(ROOT / "data" / "sigmaassure.db")))
    store = RuleStore(path)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        store.initialize()
        yield

    app = FastAPI(title="SigmaAssure", version="0.1.0", lifespan=lifespan)

    @app.exception_handler(RuleNotFound)
    async def rule_not_found(_: Request, error: RuleNotFound) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=404)

    @app.exception_handler(RevisionConflict)
    async def revision_conflict(_: Request, error: RevisionConflict) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=409)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "profile": PROFILE_VERSION}

    @app.get("/api/replay/demo")
    def get_replay_demo() -> ReplayDemo:
        return demo_setup()

    @app.post("/api/replay/demo/{number}")
    def run_replay_demo(number: Annotated[int, PathParam(ge=1)]) -> ReplayRun:
        if number not in DEMO_RULES:
            raise HTTPException(status_code=404, detail="That demo revision was not found.")
        return replay(demo_revision(number), fixture_dataset())

    @app.post("/api/rules/validate", openapi_extra=json_body(RuleInput))
    def preview_rule(payload: Input) -> Validation:
        return validate_rule(payload.yaml)

    @app.post(
        "/api/rules", status_code=201, openapi_extra=json_body(RuleInput),
        responses={200: {"description": "This source has already been imported"}},
    )
    def import_rule(payload: Input, response: Response) -> RuleWrite:
        result = store.import_rule(payload, validate_rule(payload.yaml))
        response.status_code = 201 if result.created else 200
        return result

    @app.post(
        "/api/rules/create", status_code=201, openapi_extra=json_body(NewRuleInput),
        responses={200: {"description": "Retry of an already saved new rule"}, 409: {"description": "Conflicting request identifier"}},
    )
    def create_rule(payload: AuthoredInput, response: Response) -> RuleWrite:
        result = store.create_rule(payload, validate_save(payload))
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
        return store.lookup(str(rule_id))

    @app.get("/api/rules/{rule_id}/revisions")
    def list_revisions(
        rule_id: UUID,
        limit: Annotated[int, Query(ge=1, le=100)] = 20,
        offset: Annotated[int, Query(ge=0)] = 0,
    ) -> RevisionPage:
        return store.history(str(rule_id), limit, offset)

    @app.get("/api/rules/{rule_id}/revisions/{number}")
    def get_revision(rule_id: UUID, number: Annotated[int, PathParam(ge=1, le=2_147_483_647)]) -> RuleDetail:
        return store.revision(str(rule_id), number)

    @app.post("/api/rules/{rule_id}/revisions/{number}/replay")
    def replay_revision(rule_id: UUID, number: Annotated[int, PathParam(ge=1, le=2_147_483_647)]) -> ReplayRun:
        saved = store.revision(str(rule_id), number)
        return replay(saved_revision_source(saved), fixture_dataset())

    @app.post(
        "/api/rules/{rule_id}/revisions", status_code=201, openapi_extra=json_body(RevisionInput),
        responses={200: {"description": "Unchanged content or a completed retry"}, 409: {"description": "Stale base revision"}},
    )
    def save_revision(rule_id: UUID, payload: EditInput, response: Response) -> RuleWrite:
        result = store.edit_rule(str(rule_id), payload, validate_save(payload))
        response.status_code = 201 if result.created else 200
        return result

    static_dir = ROOT / "frontend" / "dist"
    if serve_frontend and (static_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")

    return app


app = create_app()
