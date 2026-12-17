import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal, TypeVar
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Path as PathParam, Query, Request, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ValidationError
from starlette.formparsers import MultiPartException, MultiPartParser

from .corpus import import_corpus
from .corpus_snapshot import SnapshotCommitMismatch, SnapshotNotFound, pinned_snapshot, verify_snapshot
from .detection_runs import (
    MAX_RUN_REQUEST_BYTES, DetectionRun, DetectionRunInput, DetectionRunPage, InvalidEventInput, RunMatcher,
    RunRevisionRef, read_events, run_revision,
)
from .detection_store import DetectionStore
from .formal_solver import FormalComparison, FormalComparisonInput, FormalProfile, compare_revisions
from .lab_runs import MAX_EVTX, MAX_REPORT, LabRun, LabRunPage, LabStore, RunId
from .matcher import MatcherUnavailable, PinnedMatcher
from .models import (
    CORPUS_BATCH_SIZE, MAX_YAML_BYTES, PROFILE_VERSION, Check, CorpusInput, CorpusReport, CorpusSnapshotInfo,
    CorpusSourcePage, CorpusVerification, CorpusVerificationInput,
    DeleteAllInput, DeleteRulesInput, DuplicateInput, LibraryDeletionSnapshot, MatcherAvailability, MatcherLoadInput,
    MatcherLoadReport, MatcherSummary, NewRuleInput, RevisionInput, RevisionMatcherStatus, RevisionPage, RuleDetail, RuleFilters,
    RuleInput, RulePage, RuleWrite, StarState, Validation,
)
from .rule_review import RulePreview, RuleReview, preview_rule
from .rule_source import RuleLogic, describe_logic, duplicate_input
from .store import RevisionConflict, RuleNotFound, RuleStore
from .validation import validate_rule

ROOT = Path(__file__).resolve().parents[1]
MAX_REQUEST_BYTES = MAX_YAML_BYTES * 6 + 4096
MAX_CORPUS_REQUEST_BYTES = CORPUS_BATCH_SIZE * (MAX_YAML_BYTES * 6 + 8192)
Payload = TypeVar("Payload", bound=BaseModel)


def json_body(model: type[BaseModel]) -> dict:
    return {"requestBody": {"required": True, "content": {"application/json": {"schema": model.model_json_schema()}}}}


async def read_payload(
    request: Request, model: type[Payload], limit: int = MAX_REQUEST_BYTES, *, upload: str = "rule",
) -> Payload:
    content_type = request.headers.get("content-type", "").split(";", 1)[0].lower()
    if content_type != "application/json":
        raise HTTPException(status_code=415, detail=f"Send {upload} content as application/json.")
    buffer = bytearray()
    async for chunk in request.stream():
        if len(buffer) + len(chunk) > limit:
            raise HTTPException(status_code=413, detail=f"The {upload} upload exceeds the request limit.")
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


async def read_corpus(request: Request) -> CorpusInput:
    return await read_payload(request, CorpusInput, MAX_CORPUS_REQUEST_BYTES)


async def read_snapshot_verification(request: Request) -> CorpusVerificationInput:
    return await read_payload(request, CorpusVerificationInput, 1024 * 1024)


async def read_matcher_load(request: Request) -> MatcherLoadInput:
    return await read_payload(request, MatcherLoadInput, 4096)


async def read_formal_comparison(request: Request) -> FormalComparisonInput:
    return await read_payload(request, FormalComparisonInput, 4096)


async def read_detection_input(request: Request) -> DetectionRunInput:
    return await read_payload(request, DetectionRunInput, MAX_RUN_REQUEST_BYTES, upload="event")


async def read_lab_files(request: Request) -> tuple[bytes, bytes | None]:
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "multipart/form-data":
        raise HTTPException(415, "Upload the lab files as multipart/form-data.")

    async def limited_stream():
        size = 0
        async for chunk in request.stream():
            size += len(chunk)
            if size > MAX_EVTX + MAX_REPORT + 16384:
                raise HTTPException(413, "The lab upload exceeds the request limit.")
            yield chunk

    try:
        form = await MultiPartParser(request.headers, limited_stream(), max_files=2, max_fields=0).parse()
    except MultiPartException as error:
        raise HTTPException(422, "Send one run.json and at most one sysmon.evtx.") from error
    try:
        if set(form) not in ({"report"}, {"report", "evtx"}) or len(form.multi_items()) != len(form):
            raise HTTPException(422, "Choose one run.json and its optional Sysmon export.")
        files = {}
        for name, upload in form.items():
            filename, limit = ("run.json", MAX_REPORT) if name == "report" else ("sysmon.evtx", MAX_EVTX)
            if not upload.filename or upload.filename.lower() != filename or not upload.size:
                raise HTTPException(422, f"Choose a nonempty {filename} file.")
            if upload.size > limit:
                raise HTTPException(413, f"{filename} exceeds the {limit:,} byte limit.")
            files[name] = await upload.read()
        return files["report"], files.get("evtx")
    finally:
        await form.close()


async def read_new_rule(request: Request) -> NewRuleInput:
    return await read_payload(request, NewRuleInput)


async def read_revision(request: Request) -> RevisionInput:
    return await read_payload(request, RevisionInput)


async def read_duplicate(request: Request) -> DuplicateInput:
    return await read_payload(request, DuplicateInput)


async def read_delete_rules(request: Request) -> DeleteRulesInput:
    return await read_payload(request, DeleteRulesInput)


async def read_delete_all(request: Request) -> DeleteAllInput:
    return await read_payload(request, DeleteAllInput)


async def read_star(request: Request) -> StarState:
    return await read_payload(request, StarState)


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
FolderInput = Annotated[CorpusInput, Depends(read_corpus)]
SnapshotInput = Annotated[CorpusVerificationInput, Depends(read_snapshot_verification)]
MatcherInput = Annotated[MatcherLoadInput, Depends(read_matcher_load)]
FormalInput = Annotated[FormalComparisonInput, Depends(read_formal_comparison)]
DetectionInput = Annotated[DetectionRunInput, Depends(read_detection_input)]
AuthoredInput = Annotated[NewRuleInput, Depends(read_new_rule)]
EditInput = Annotated[RevisionInput, Depends(read_revision)]
CopyInput = Annotated[DuplicateInput, Depends(read_duplicate)]
RemoveInput = Annotated[DeleteRulesInput, Depends(read_delete_rules)]
DeleteLibraryInput = Annotated[DeleteAllInput, Depends(read_delete_all)]
StarInput = Annotated[StarState, Depends(read_star)]
RevisionNumber = Annotated[int, PathParam(ge=1, le=2_147_483_647)]


def create_app(
    database_path: Path | None = None, *, serve_frontend: bool = True, matcher: PinnedMatcher | None = None,
) -> FastAPI:
    path = database_path or Path(os.environ.get("SIGMAASSURE_DB", str(ROOT.parent / "data" / "sigmaassure.db")))
    store = RuleStore(path)
    runner = matcher or PinnedMatcher()
    runs = DetectionStore(store)
    lab = LabStore(store)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        store.initialize()
        runs.recover()
        yield

    app = FastAPI(title="SigmaAssure", version="0.1.0", lifespan=lifespan)

    @app.exception_handler(RuleNotFound)
    async def rule_not_found(_: Request, error: RuleNotFound) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=404)

    @app.exception_handler(RevisionConflict)
    async def revision_conflict(_: Request, error: RevisionConflict) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=409)

    @app.exception_handler(SnapshotNotFound)
    async def snapshot_not_found(_: Request, error: SnapshotNotFound) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=404)

    @app.exception_handler(SnapshotCommitMismatch)
    async def snapshot_commit_conflict(_: Request, error: SnapshotCommitMismatch) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=409)

    @app.exception_handler(MatcherUnavailable)
    async def matcher_unavailable(_: Request, error: MatcherUnavailable) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=503)

    @app.get("/api/health")
    def health(response: Response) -> dict[str, str]:
        response.headers["Cache-Control"] = "no-store"
        return {"status": "ok", "profile": PROFILE_VERSION}

    @app.post("/api/rules/validate", openapi_extra=json_body(RuleInput))
    def preview_draft(payload: Input) -> RulePreview:
        return preview_rule(payload.yaml)

    @app.post(
        "/api/rules", status_code=201, openapi_extra=json_body(RuleInput),
        responses={200: {"description": "This source is already imported or was restored after deletion"}},
    )
    def import_rule(payload: Input, response: Response) -> RuleWrite:
        result = store.import_rule(payload, validate_rule(payload.yaml))
        response.status_code = 201 if result.created else 200
        return result

    @app.post("/api/rules/import-folder", openapi_extra=json_body(CorpusInput))
    def import_folder(payload: FolderInput) -> CorpusReport:
        return import_corpus(store, payload)

    @app.get("/api/rules/corpus-snapshots")
    def corpus_snapshots() -> list[CorpusSnapshotInfo]:
        return [pinned_snapshot()[0]]

    @app.post("/api/rules/corpus-snapshots/{snapshot_id}/verify", openapi_extra=json_body(CorpusVerificationInput))
    def verify_corpus(snapshot_id: str, payload: SnapshotInput) -> CorpusVerification:
        return verify_snapshot(snapshot_id, payload.files)

    @app.get("/api/rules/matcher")
    def matcher_status() -> MatcherAvailability:
        return runner.availability()

    @app.get("/api/rules/matcher-summary")
    def matcher_summary(response: Response) -> MatcherSummary:
        response.headers["Cache-Control"] = "no-store"
        return store.matcher_summary(runner.profile.fingerprint)

    @app.post("/api/rules/matcher-load", openapi_extra=json_body(MatcherLoadInput))
    def check_matcher_load(payload: MatcherInput) -> MatcherLoadReport:
        return MatcherLoadReport(
            profile=runner.profile, items=runner.assess(store, [str(revision_id) for revision_id in payload.revision_ids]),
        )

    @app.get("/api/rules/formal-profile")
    def formal_profile() -> FormalProfile:
        return FormalProfile()

    @app.post("/api/rules/formal-comparisons", status_code=201, openapi_extra=json_body(FormalComparisonInput))
    def compare_rules(payload: FormalInput) -> FormalComparison:
        left, right = store.revision_sources_by_id([str(payload.left_revision_id), str(payload.right_revision_id)])
        result = compare_revisions(left, right, payload.budget_ms, budget_scope=payload.budget_scope)
        store.record_formal_comparison(str(result.id), left.revision_id, right.revision_id, result.model_dump_json())
        return result

    @app.get("/api/rules/formal-comparisons/{comparison_id}")
    def saved_comparison(comparison_id: UUID) -> FormalComparison:
        return FormalComparison.model_validate_json(store.formal_comparison(str(comparison_id)))

    @app.post(
        "/api/lab-runs", status_code=201,
        responses={200: {"description": "The same evidence was already imported"}},
        openapi_extra={"requestBody": {"required": True, "content": {"multipart/form-data": {"schema": {
            "type": "object", "required": ["report"], "properties": {
                "report": {"type": "string", "format": "binary", "description": "M03 run.json"},
                "evtx": {"type": "string", "format": "binary", "description": "sysmon.evtx required for COMPLETED"},
            },
        }}}}},
    )
    def import_lab_run(files: Annotated[tuple[bytes, bytes | None], Depends(read_lab_files)], response: Response) -> LabRun:
        try:
            run, created = lab.save(*files)
        except RevisionConflict:
            raise
        except ValueError as error:
            raise HTTPException(422, str(error)) from error
        response.status_code = 201 if created else 200
        response.headers["Cache-Control"] = "no-store"
        return run

    @app.get("/api/lab-runs")
    def lab_history(
        response: Response, offset: Annotated[int, Query(ge=0, le=2_147_483_647)] = 0,
        limit: Annotated[int, Query(ge=1, le=30)] = 12,
    ) -> LabRunPage:
        response.headers["Cache-Control"] = "no-store"
        return lab.list(offset, limit)

    @app.get("/api/lab-runs/{run_id}")
    def lab_run(run_id: RunId, response: Response) -> LabRun:
        response.headers["Cache-Control"] = "no-store"
        return lab.get(run_id)

    @app.get("/api/lab-runs/{run_id}/{filename}", response_class=Response)
    def download_lab_evidence(run_id: RunId, filename: Literal["run.json", "sysmon.evtx"]) -> Response:
        return Response(lab.original(run_id, filename), media_type="application/octet-stream", headers={
            "Cache-Control": "no-store", "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        })

    @app.post(
        "/api/detection-runs", status_code=201, openapi_extra=json_body(DetectionRunInput),
        responses={200: {"description": "The same request ID and inputs were already recorded"}},
    )
    def create_detection_run(payload: DetectionInput, response: Response) -> DetectionRun:
        try:
            events = read_events(payload.events_base64)
        except InvalidEventInput as error:
            raise HTTPException(status_code=422, detail=str(error)) from error
        requested = [str(payload.baseline_revision_id)]
        if payload.candidate_revision_id:
            requested.append(str(payload.candidate_revision_id))
        targets = store.revision_sources_by_id(requested)
        if len(targets) == 2 and targets[0].rule_id != targets[1].rule_id:
            raise HTTPException(status_code=422, detail="Choose two saved revisions of the same rule.")
        sources = [RunRevisionRef.snapshot(targets[0], "baseline")]
        if len(targets) == 2:
            sources.append(RunRevisionRef.snapshot(targets[1], "candidate"))
        matcher_snapshot = RunMatcher.snapshot(runner)
        run_id = str(payload.request_id)
        if runs.start(payload, events, matcher_snapshot, sources):
            results = [(source, run_revision(runner, matcher_snapshot, target, events))
                       for source, target in zip(sources, targets, strict=True)]
            runs.finish(run_id, results)
        else:
            response.status_code = 200
        response.headers["Cache-Control"] = "no-store"
        return runs.lookup(run_id)

    @app.get("/api/detection-runs")
    def detection_runs(
        response: Response,
        limit: Annotated[int, Query(ge=1, le=30)] = 12,
        offset: Annotated[int, Query(ge=0, le=2_147_483_647)] = 0,
    ) -> DetectionRunPage:
        response.headers["Cache-Control"] = "no-store"
        return runs.list(limit, offset)

    @app.get("/api/detection-runs/sample-events", response_class=Response)
    def sample_detection_events() -> Response:
        return Response(runner.events, media_type="application/json")

    @app.get("/api/detection-runs/{run_id}")
    def detection_run(run_id: UUID, response: Response) -> DetectionRun:
        response.headers["Cache-Control"] = "no-store"
        return runs.lookup(str(run_id))

    @app.get("/api/detection-runs/{run_id}/export", response_class=Response)
    def export_detection_run(run_id: UUID) -> Response:
        report = runs.lookup(str(run_id))
        return Response(report.model_dump_json(indent=2) + "\n", media_type="application/json", headers={
            "Cache-Control": "no-store", "Content-Disposition": f'attachment; filename="sigmaassure-run-{run_id}.json"',
        })

    @app.get("/api/detection-runs/{run_id}/input", response_class=Response)
    def download_detection_input(run_id: UUID) -> Response:
        return Response(runs.input_bytes(str(run_id)), media_type="application/json", headers={
            "Cache-Control": "no-store", "Content-Disposition": f'attachment; filename="sigmaassure-events-{run_id}.json"',
        })

    @app.post(
        "/api/rules/create", status_code=201, openapi_extra=json_body(NewRuleInput),
        responses={200: {"description": "Retry of an already saved new rule"}, 409: {"description": "Conflicting request identifier"}},
    )
    def create_rule(payload: AuthoredInput, response: Response) -> RuleWrite:
        result = store.create_rule(payload, validate_save(payload))
        response.status_code = 201 if result.created else 200
        return result

    @app.get("/api/rules")
    def list_rules(filters: Annotated[RuleFilters, Query()]) -> RulePage:
        return store.list_rules(filters)

    @app.get("/api/rules/delete-all")
    def preview_library_deletion(response: Response) -> LibraryDeletionSnapshot:
        response.headers["Cache-Control"] = "no-store"
        return store.deletion_snapshot()

    @app.post(
        "/api/rules/delete-all", status_code=204, openapi_extra=json_body(DeleteAllInput),
        responses={409: {"description": "The active library changed after confirmation preview"}},
    )
    def delete_library(payload: DeleteLibraryInput) -> Response:
        store.delete_all(payload.fingerprint)
        return Response(status_code=204)

    @app.get("/api/rules/{rule_id}")
    def get_rule(rule_id: UUID) -> RuleDetail:
        return store.lookup(str(rule_id))

    @app.post(
        "/api/rules/delete", status_code=204, openapi_extra=json_body(DeleteRulesInput),
        responses={404: {"description": "A selected rule was not found"}, 409: {"description": "Newer revision saved"}},
    )
    def delete_rules(payload: RemoveInput) -> Response:
        store.delete_rules({str(rule_id): str(revision_id) for rule_id, revision_id in payload.base_revisions.items()})
        return Response(status_code=204)

    @app.put("/api/rules/{rule_id}/star", openapi_extra=json_body(StarState))
    def star_rule(rule_id: UUID, payload: StarInput) -> StarState:
        store.set_star(str(rule_id), payload.starred)
        return payload

    @app.get("/api/rules/{rule_id}/revisions")
    def list_revisions(
        rule_id: UUID,
        limit: Annotated[int, Query(ge=1, le=100)] = 20,
        offset: Annotated[int, Query(ge=0)] = 0,
    ) -> RevisionPage:
        return store.history(str(rule_id), limit, offset)

    @app.get("/api/rules/{rule_id}/revisions/{number}")
    def get_revision(rule_id: UUID, number: RevisionNumber) -> RuleDetail:
        return store.revision(str(rule_id), number)

    @app.get("/api/rules/{rule_id}/revisions/{number}/matcher-load")
    def revision_matcher_load(rule_id: UUID, number: RevisionNumber) -> RevisionMatcherStatus:
        revision_id = store.revision(str(rule_id), number).revision.id
        assessment = store.matcher_assessments([revision_id], runner.profile.fingerprint).get(revision_id)
        return RevisionMatcherStatus(matcher=runner.availability(), assessment=assessment)

    @app.get("/api/rules/{rule_id}/revisions/{number}/sources")
    def revision_sources(
        rule_id: UUID, number: RevisionNumber,
        limit: Annotated[int, Query(ge=1, le=100)] = 20,
        offset: Annotated[int, Query(ge=0, le=2_147_483_647)] = 0,
    ) -> CorpusSourcePage:
        return store.corpus_sources(str(rule_id), number, limit, offset)

    @app.get("/api/rules/{rule_id}/revisions/{number}/logic")
    def revision_logic(rule_id: UUID, number: RevisionNumber) -> RuleLogic:
        return describe_logic(store.revision(str(rule_id), number))

    @app.get("/api/rules/{rule_id}/revisions/{number}/review")
    def revision_review(rule_id: UUID, number: RevisionNumber) -> RuleReview:
        rule = store.revision(str(rule_id), number)
        return preview_rule(rule.yaml).review

    @app.post("/api/rules/{rule_id}/revisions/{number}/duplicate", status_code=201,
              openapi_extra=json_body(DuplicateInput),
              responses={200: {"description": "Retry of the same duplication request"}})
    def duplicate_revision(rule_id: UUID, number: RevisionNumber, payload: CopyInput, response: Response) -> RuleWrite:
        source = store.revision(str(rule_id), number)
        try:
            candidate = duplicate_input(source, payload.request_id)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        result = store.create_rule(candidate, validate_save(candidate), source_revision_id=source.revision.id)
        response.status_code = 201 if result.created else 200
        return result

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
