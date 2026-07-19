# Project Handoff

## Current project goal

Keep the Web consumer aligned with released `spec-v1.4.0` while simplifying the workflow detail experience and keeping API Workflow test runs usable.

## Completed work in this session

- Updated the `ssot` submodule and `SSOT_VERSION` from `spec-v1.3.0` to released `spec-v1.4.0` commit `6f75b7dd187bb0d05e3e42fc2d720f026df47c85`.
- Regenerated the application-platform TypeScript client from the v1.4.0 OpenAPI contract.
- Removed workflow lifecycle filters, status fields, archive/restore actions, embedded `object_info` snapshots/checksums and persisted dependency snapshot consumers.
- Removed `comfyui_object_info` and `comfyui_dependencies` from template-version forms and local projections; ComfyUI versions retain only API Workflow and template contract inputs.
- Added EngineInstance directory status to the shared engine table plus permission-gated current-catalog read and manual refresh actions.
- Allowed `aiapp.engine_instance.read` users to reach the engine page while keeping engine and binding mutations separately permission-gated.
- Updated workflow conversion and test-run forms so candidate data reloads from the selected EngineInstance; missing, stale, disabled or non-online ComfyUI instances are visibly ineligible.
- Changed workflow detail loading so the primary detail renders before validation, engine-directory and capability-definition auxiliary requests finish.
- Enabled nginx gzip for JSON/problem JSON and other compressible Web/proxy response types with `Vary: Accept-Encoding`.
- Migrated the Vite application-platform mock to v1.4.0, including current catalog endpoints and removal of snapshot/lifecycle fields.
- Removed the workflow detail "实例即时解析" section and all visible compatibility-validation actions/history from that page. Existing compatible records remain an internal prerequisite and selection source for template conversion.
- Fixed API Workflow test-run parameter selection by defaulting the run target to the workflow source EngineInstance when that instance is currently eligible, which loads selectable input candidates as soon as the dialog opens.

## Files modified

- `SSOT_VERSION`
- `ssot` submodule pointer
- `web/nginx.conf`
- `web/scripts/task-center-mock.ts`
- `web/src/App.tsx`
- `web/src/components/StatusBadge.tsx`
- `web/src/components/ui/engine-instance-table.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/shared/api/generated/application-platform-client.ts`
- `web/src/styles/app.css`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- EngineInstance current `object_info` is the only Web-visible catalog fact; workflow, validation, template and test-run payloads do not retain or display catalog snapshots.
- Existing `EngineInstanceTable` and `EngineInstanceSelectorDialog` remain the canonical engine list and selector surfaces; catalog state and eligibility are shared rather than reimplemented per page.
- Historical compatible validation remains selectable for conversion, but candidate UI uses that validation's EngineInstance current catalog and the backend remains authoritative at submission.
- Raw `object_info` is shown in a bounded read-only diagnostic dialog. It is never placed in an editable form or copied into template requests.
- Workflow detail no longer exposes request-time parsing or compatibility-validation UI; test-run and conversion server checks remain authoritative.
- A new test run prefers the eligible source EngineInstance, while reused runs continue to prefer their eligible historical instance and otherwise require an explicit replacement.

## API, schema, and configuration changes

- Added client calls for `GET /api/v1/engine-instances/{engine_instance_id}/object-info` and `POST /api/v1/engine-instances/{engine_instance_id}/object-info/refresh`.
- Engine summaries now consume `object_info_available`, `object_info_refreshed_at` and `object_info_stale`.
- Nodes, input candidates, output candidates and dependencies now always send `engine_instance_id`.
- Archive/restore operations and workflow lifecycle query parameters are absent from the generated client.
- `web/nginx.conf` enables gzip with proxy support, a 1 KiB threshold and JSON/problem JSON MIME coverage.

## Verification

- `npm run typecheck` passed.
- `npm run build` passed; Vite retains the existing main-chunk warning above 500 kB.
- Application-platform client regeneration is idempotent.
- `git diff --check` passed.
- SSOT commit and exact tag match `SSOT_VERSION`.
- Earlier browser smoke tests passed for the workflow list, progressive workflow detail, conversion candidate loading, engine catalog status and raw object-info dialog; the latest test-run default-instance change has typecheck/build coverage but still needs deployed-backend smoke testing.
- The raw catalog dialog fits at a 390x844 viewport with no document-level horizontal overflow.
- Browser logs contain only existing Electron/React Router warnings and the previously known shared `DialogOverlay` ref warning.

## Remaining work

- Verify this Web build against a backend that implements `spec-v1.4.0`; the local Vite mock now represents the expected contract, but this repository does not contain the backend migration.
- Verify deployed nginx responses with `Accept-Encoding: gzip`, including `Content-Encoding: gzip`, `Vary: Accept-Encoding` and materially reduced transfer size for a representative large raw catalog.
- Add automated browser coverage if continued regression protection is required for instance switching, stale eligibility and the raw catalog dialog.
- Smoke-test API Workflow test-run parameter selection against a deployed v1.4.0 backend, including an unavailable source instance and selecting a replacement instance.

## Known issues and risks

- This machine has no nginx executable, so `web/nginx.conf` was statically reviewed but not run through `nginx -t` or a real compression request.
- Vite reports the existing JavaScript chunk above 500 kB.
- The shared shadcn dialog still emits the pre-existing `DialogOverlay` ref warning.
- No automated frontend browser test suite currently exists; the v1.4.0 flows were verified manually through the in-app browser.

## Recommended next task

Run an authenticated end-to-end smoke test against the deployed v1.4.0 backend, focusing on API Workflow test-run parameter selection, replacement-instance loading and submission validation.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
