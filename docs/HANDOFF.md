# Project Handoff

## Current project goal

Deliver the Web consumer for released `spec-v1.5.1` across global SSE, Task Center, Application Platform Artifact projections, and Asset Library. Real acceptance must run through Web `9990` against backend `8080` using an independently resettable E2E database.

## Completed work in this session

### Phase 0: contract and infrastructure implementation

- Pinned `ssot` to `spec-v1.5.1` commit `f55c2439c6527e1716c2824ee3b84b84ebaf623c` and updated `SSOT_VERSION`.
- Added a shared OpenAPI generator and generated v1.5.1 clients for SSE, Task Center, Application Platform, and Asset Library.
- Extended `ApiClient` for Blob responses, merged headers, cancellation, and structured `retryable`/`data` errors.
- Added React Query, Fetch Event Source, hash-wasm, p-limit, p-retry, Vitest, Testing Library, and Playwright.
- Mounted QueryClient, added query keys, test setup, real-backend Playwright profiles, and guarded E2E global setup.
- Preserved the existing uncommitted CSS split and fixed self-referential radius/shadow tokens.

### Phase 1: global SSE implementation

- Added one permission-gated SSE connection per authenticated browser tab.
- Added per-user/per-tab session cursors, `Last-Event-ID`, event-ID deduplication, aggregate-version ordering, AtomicTask terminal protection, unknown-event tolerance, and 1/2/3/5/15 second backoff.
- Added resync boundary capture, HTTP fact refresh, buffered replay, degraded-state polling at 5 seconds active/20 seconds background, and recovery resync before incremental processing resumes.
- Routed task, Artifact, AssetVersion, and ApplicationRun events to React Query invalidation keys.

### Phase 2: Task Center implementation

- Migrated AtomicTask, Attempt, TaskGroup, DAGTaskGroup, TaskSchedule, ScheduleExecution, and ScheduleReconcileState reads to React Query.
- Kept command interaction state separate from HTTP/SSE facts for cancel, retry, pause, resume, and delete.
- Added structured `TaskOutput` rendering for Artifact/Representation references and displayed Attempt `resource_version`.
- Retained v1.5.1 reconcile summaries, including irreparable/repaired counts.

### Phase 3: Application Platform implementation

- Replaced the local legacy Artifact projection with generated `ApplicationArtifactRef`/`ApplicationRun` types.
- Fixed newly created ApplicationRuns being cleared by application detail refresh.
- Added `/applications/runs/:runId` using React Query and per-Artifact fact queries.
- Added separate task creation/status projection, Artifact processing/registration status, preview, error, Artifact navigation, and Asset navigation.
- Kept WorkflowTestRun on its existing polling path.

### Phase 4/5: Asset Library implementation

- Replaced the legacy Assets page with v1.5.1 routes: `/assets/library`, detail, `/assets/artifacts`, `/assets/collections`, and `/assets/recycle-bin`.
- Added shared Asset table with list/small-icon/large-icon modes and reusable selection behavior.
- Added keyword, selector, natural-language, media type, source, status, sorting, and pagination controls.
- Added canonical text/prompt creation and upload/append-version flows.
- Upload uses incremental SHA256, at most two concurrent files, sequential per-file parts, server deduplication, progress, cancellation, and retry only for retryable failures.
- Added 20/80 Asset detail with overview, versions, lineage/relations, usages/references, technical facts, processing records, controlled Representation preview/download, and current-version switching.
- Added labels/tags editing and per-item batch label results.
- Added Artifact browsing and create-Asset/append-version registration.
- Added Collection hierarchy, member selection, pinned/current version policy, sorting, and removal.
- Added soft delete, restore, permanent delete confirmation, and blocking-reference error preservation.
- Batch archive/delete remain disabled because SSOT has no batch API.

### Phase 6 verification completed so far

- Added guarded real-E2E projects for `1280x720` and `390x844`.
- Global setup requires full permissions, an E2E/test database name, and an explicit reset/seed executable before mutations.
- Added real-browser route overflow checks and upload/dedup/chunk/cancel/refresh scenarios.
- In-app browser verification passed at both required viewports with no page-level horizontal overflow; table overflow stays inside the list container.

### 2026-07-21 Asset detail blank-page fix

- Fixed an infinite WorkspaceHeader update loop on `/assets/library/:assetId` by memoizing the detail page Header actions.
- Reverified the uploaded image detail against the real `8080` API: preview, metadata, status, and tabs render, with no browser console errors.

## Files added or modified

- SSOT/version: `ssot`, `SSOT_VERSION`
- Handoff/config: `.gitignore`, `docs/HANDOFF.md`, `web/package*.json`
- Generators: `web/scripts/lib/generate-openapi-client.mjs`, four domain generator entry points
- Generated clients: Task Center, Application Platform, SSE, Asset Library
- Infrastructure: `web/src/shared/api/client.ts`, query client/keys, realtime provider/tests
- Pages: `App.tsx`, `TaskCenter.tsx`, `ApplicationPlatform.tsx`, `Assets.tsx`
- Shared UI: ApplicationRun Artifact table, Asset table, upload queue, form-layout compatibility
- Tests/config: Vitest setup/config, Playwright config/global setup/readiness scenarios
- Styles: existing split `app.css`, `tokens.css`, `layout.css`, `components.css`

## Architectural and design decisions

- HTTP APIs remain the only fact source; SSE invalidates/refetches facts and never fabricates complete resources.
- Artifact processing, Artifact registration, AtomicTask, and AssetVersion processing remain independent versioned aggregates.
- The Web directly consumes v1.5.1 Asset contracts; the old Assets page/private upload paths were removed from the Asset Library surface.
- Preview/download use Representation content or short access URLs only.
- Resource selection shows names and uses shared Asset table behavior; user-facing forms do not require manual Asset IDs.
- Destructive real E2E cannot run against a normal persistent database, even when `OMNIMAM_E2E_ALLOW_MUTATION=1` is set.

## Verification results

- `npm run generate:clients`: passed.
- `npm run typecheck`: passed.
- `npm test`: 4 files, 5 tests passed.
- `npm run build`: passed.
- `git diff --check`: passed.
- Browser visual/overflow check: passed at `1280x720` and `390x844` on dev URL `http://127.0.0.1:9991`.
- Production bundle warning remains: main JS is about 1.22 MB before gzip.
- `npm run test:e2e:real`: blocked in global setup; no destructive test ran.

## Backend state and blockers observed on 2026-07-20

- `8080` now exposes v1.5.1 Asset, Artifact, Collection, and SSE routes. SSE returns `connection.ready`.
- `/api/v1/me` still lacks: `asset.upload`, `asset.label.manage`, `asset.collection.read`, `asset.collection.manage`, `asset.artifact.read`, `asset.artifact.register`, `asset.content.read`, `asset.representation.read`, `asset.reference.read`, `task.atomic.operate`, `task.group.operate`, `task.schedule.manage`, `sse.stream.read`, and `sse.history.read`.
- The running backend uses the persistent `omnimam` database/volume, not a disposable E2E database.
- No reset/seed executable or deterministic fixture manifest was found.
- AtomicTask responses still expose the old free-form output shape rather than v1.5.1 `TaskOutput` Artifact/Representation references.
- Because frontend visibility is permission-driven, Artifact/Collection/upload/SSE capabilities remain hidden in the live app until `/me` is corrected.

## Remaining work

1. Point `8080` at a disposable database whose name contains `e2e` or `test`, provide a deterministic reset/seed executable, and supply it through `OMNIMAM_E2E_RESET_EXECUTABLE`/`OMNIMAM_E2E_RESET_ARGS`.
2. Update `/me` to return all released v1.5.1 permissions listed above.
3. Update Task Center runtime responses/fixtures to the generated v1.5.1 TaskOutput and Attempt contracts.
4. Run the real desktop/mobile Playwright suite, fix integration defects, and record fixture IDs/results.
5. Migrate the out-of-scope workflow-canvas Asset consumer away from legacy `listAssets`, `uploadAsset`, and direct content/thumbnail URLs before claiming repository-wide removal of legacy Asset calls.
6. Add deterministic ApplicationRun success/failure/preview-order fixtures and Task Center success/failure/retry/cancel/Group/DAG fixtures to the real suite.
7. Split the production entry bundle after functional E2E acceptance.

## Recommended next task

Unblock real acceptance on the backend first: add the v1.5.1 default permission set, run `8080` against a disposable resettable database, seed deterministic Task/Application/Artifact fixtures, then rerun `npm run test:e2e:real` without weakening the guard.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
