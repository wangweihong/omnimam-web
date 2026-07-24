# Project Handoff

## Current project goal

Align the Web frontend with released SSOT `spec-v1.7.7` for Application Platform ComfyUI workflow import and visual-workflow conversion.

## Completed in this session

1. Read the SSOT product workflow and Web implementation rules.
2. Updated the `ssot/` submodule from `spec-v1.7.6` to `spec-v1.7.7` at commit `7a78d017023538cb810a2299679b5cfb2fa3731e` and synchronized `SSOT_VERSION`.
3. Regenerated the Application Platform API client from the v1.7.7 OpenAPI contract.
4. Removed `source_engine_instance_id` from workflow import UI, request payloads, list filters, detail rendering, and mock workflow data. Import now previews either a visual or API workflow without requiring an EngineInstance or `object_info`.
5. Added an explicit visual-workflow conversion dialog. It uses the shared EngineInstance selector, disables instances that are not ComfyUI, enabled, online, or backed by a fresh object-info directory, and submits `engine_instance_id` with the workflow `resource_version`.
6. Updated the local Application Platform mock with the new conversion request path and v1.7.7 workflow shape.
7. Fixed workflow test-run gating without changing the dialog layout: clicking “试运行” now opens the EngineInstance selector first; only after a valid instance is confirmed does the parameter/output dialog render. The selected instance remains displayed in the existing bottom section, and candidate checkboxes are rendered after its input/output queries load.

## Files modified

- `SSOT_VERSION`
- `ssot` submodule pointer
- `web/src/shared/api/generated/application-platform-client.ts`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/scripts/task-center-mock.ts`
- `docs/HANDOFF.md`
- `web/tsconfig.tsbuildinfo` refreshed by TypeScript typecheck.

## Key architectural or design decisions

- Workflow import follows SSOT `BR-AIAPP-186`: the frontend does not select, submit, persist, or infer an EngineInstance during import, and does not duplicate server-side `object_info` parsing.
- Visual conversion follows `BR-AIAPP-187`: instance selection is an explicit user action at conversion time, and the shared selector remains the single resource-selection surface.
- Test-run instance selection remains independent and continues to resolve candidates against the selected target instance.
- Test-run candidates are target-instance dependent, so the UI intentionally resolves the instance before rendering selectable inputs and outputs; this prevents an empty candidate graph from appearing as a broken checkbox state.

## API, schema, or configuration changes

- `SSOT_VERSION` now pins `spec-v1.7.7`.
- Generated Application Platform client now removes `source_engine_instance_id` from workflow/list/import contracts and adds `ComfyUIWorkflowAPIConversionRequest` with `engine_instance_id` and `resource_version`.
- No new API paths, fields, errors, permissions, or business states were invented outside the released SSOT.

## Verification

- `npm run typecheck` passed.
- `npm test -- --run` passed: 17 files, 73 tests.
- Local browser verification passed: instance-first flow opened the test dialog and the input checkbox changed to checked state.
- Existing i18n and generated-client conventions remain unchanged.

## Remaining work

- Add focused component coverage for import without an EngineInstance and visual conversion validation/submission.
- Verify the backend enforces the v1.7.7 enabled/online/fresh-directory gate and does not persist the conversion instance on the workflow.

## Known issues or technical debt

- The v1.7.7 conversion dialog currently reuses existing generic translation keys; dedicated copy can be added when product copy is published.
- Page-level tests do not yet assert that stale or unavailable conversion instances are excluded from submission.
- Page-level tests do not yet cover the instance-first test-run preflight; the behavior was verified manually in the local browser.

## Recommended next task

Add component tests for the v1.7.7 import and conversion flows, then run an end-to-end check against a backend implementing the new OpenAPI contract.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
