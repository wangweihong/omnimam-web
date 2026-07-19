# Project Handoff

## Current project goal

Complete the OmniMAM Web Task Center `spec-v1.3.0` increment for MATERIALIZED/RECONCILE schedules and prepare it for review and integration with the verified server implementation.

## Completed work in this session

- Updated the `ssot` submodule and `SSOT_VERSION` to released `spec-v1.3.0` commit `34e1994c9170553f3bcceb7b01b9d640a3698361` using the local `/home/wwhvw/codespace/omnimam-spec` release.
- Regenerated the Task Center API client from the released OpenAPI contract.
- Added TaskSchedule execution-mode filtering with URL persistence and mode-aware list presentation.
- Added mode-aware schedule details, RECONCILE lightweight history, and locally isolated reconcile-state loading.
- Added SYSTEM schedule protection: deletion is always hidden, and pause/resume/edit require `task.schedule.manage` plus `ADMIN` or `SUPER_ADMIN`.
- Added the SYSTEM RECONCILE edit dialog for cron, timezone, config JSON, concurrency, item limit, and timeout controls using shadcn UI, `react-hook-form`, and `zod`.
- Preserved MATERIALIZED target display, history links, pause/resume, and soft-delete behavior.

## Files modified

- `SSOT_VERSION`
- `ssot` submodule pointer
- `web/src/App.tsx`
- `web/src/pages/TaskCenter.tsx`
- `web/src/shared/api/generated/task-center-client.ts`
- `web/src/styles/app.css`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- TaskSchedule rendering branches on the released `execution_mode`; RECONCILE never assumes a materialized `target` exists.
- Reconcile state is loaded independently from schedule details and execution history, so a reconcile-state failure does not block the rest of the page.
- The frontend uses `/api/v1/me` roles only for SYSTEM-plan presentation controls. Backend permission and protected-field enforcement remain authoritative.
- SYSTEM RECONCILE PATCH requests contain only cron, timezone, config, and the four released runtime limits; protected identity and mode fields are never submitted.
- Raw checkpoint JSON is not displayed. Only the contract's checkpoint age and lightweight/cumulative summaries are shown.

## API, schema, and configuration changes

- Generated client now supports `execution_mode` on `list_task_schedules`.
- Added generated schedule execution/management modes, reconcile spec/update, history retention, reconcile summary, and reconcile state types.
- Added generated `get_task_schedule_reconcile_state` for `GET /api/v1/task-schedules/{task_schedule_id}/reconcile-state`.
- No API, permission, error code, business state, or schema was added outside `spec-v1.3.0`.

## Verification

- `npm run generate:task-center-client` passed and is reproducible.
- `npm run typecheck` passed.
- `npm run build` passed; Vite reports the pre-existing large-chunk warning for the main bundle.
- `git diff --check` passed.

## Outstanding tasks

1. Perform authenticated browser smoke testing against the `spec-v1.3.0` server stack with USER MATERIALIZED, SYSTEM RECONCILE, admin, and non-admin fixtures.
2. Review the full diff and stage/commit only after the SSOT release is remotely available.
3. Publish `spec-v1.3.0` tag and commit `34e1994c...` to the configured SSOT submodule remote so fresh clones can resolve the pointer.

## Known issues and risks

- The configured SSOT GitHub remote does not yet advertise `spec-v1.3.0`; this work currently obtains the release from the sibling local repository and is not portable until the release is pushed.
- The repository has no automated frontend test runner, so validation is currently typecheck/build plus pending authenticated browser smoke testing.
- Vite still reports a main JavaScript chunk above 500 kB; code splitting is existing technical debt and is unrelated to this increment.

## Recommended next task

Publish the SSOT release, run authenticated browser smoke tests against the verified Task Center backend, then review and stage the coherent `spec-v1.3.0` Web change.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
