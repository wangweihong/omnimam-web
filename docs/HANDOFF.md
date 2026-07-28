# Project Handoff

## Current project goal

Keep Task Center SYSTEM RECONCILE schedule management usable for administrators: support manual runs and safe runtime-parameter editing without exposing raw cron expressions or inspection configuration JSON.

## Completed work in this session

1. Retained the released `spec-v1.7.11` TaskSchedule manual-run integration and lowercase-admin role handling.
2. Researched maintained React cron editors. `react-js-cron` requires Ant Design and `react-js-cron-mui` requires Material UI; neither fits the existing shadcn/Radix stack or the intentionally limited schedule-editing scope.
3. Replaced the raw six-part cron field with structured frequency controls for fixed second/minute/hour intervals and a daily fixed time.
4. Added lossless handling for unsupported historical cron rules: the UI shows “Keep current frequency” without revealing or rewriting the expression.
5. Removed inspection config JSON from the edit dialog and omitted `reconcile_spec.config` from PATCH requests so the backend preserves registered configuration.
6. Kept the SSOT-defined editable fields: timezone, maximum parallelism, items per cycle, per-item timeout, and overall timeout.
7. Added bilingual UI copy, cron-to-frequency conversion tests, boundary coverage, and a dialog interaction test that verifies config is not overwritten.
8. Committed the frontend implementation as `9c24084` (`fix(task-center): simplify reconcile schedule editing`).
9. Built image `frontend:9c24084` and recreated only `omnimam-frontend`; port 9990 now serves the new bundle.

## Files added or modified

- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/pages/task-schedule-frequency.ts`
- `web/src/pages/task-schedule-frequency.test.ts`
- `web/src/i18n/locales/zh-CN/task-center.json`
- `web/src/i18n/locales/en-US/task-center.json`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- No scheduling UI dependency was added. Existing shadcn `Select` and `Input` controls cover the constrained product requirement without importing a second design system.
- Supported structured schedules map to existing six-part cron contracts only at the request boundary; users do not read or write cron.
- Unsupported existing expressions default to `KEEP` and remain byte-for-byte unchanged unless the user selects a supported frequency.
- Inspection `config` remains backend-owned. Omitting it from PATCH relies on the released partial-update contract and avoids accidental replacement.
- Interval limits are 1-59 seconds, 1-59 minutes, or 1-23 hours; equivalent longer periods can use the next unit.

## API, schema, or configuration changes

- No API, SSOT, schema, dependency, or production configuration change.
- Existing `PATCH /api/v1/task-schedules/{task_schedule_id}` continues to receive `cron_expression`, `time_zone`, and safe `reconcile_spec` runtime limits.
- The frontend no longer sends `reconcile_spec.config` from this editor.

## Verification completed

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm test -- --run src/pages/task-schedule-frequency.test.ts src/pages/TaskCenter.test.tsx`: 18/18 passed.
- `npm run build`: passed; the existing large-chunk warning remains.
- Image `frontend:9c24084` built successfully and `omnimam-frontend` is running it.
- In-app browser verification at `http://127.0.0.1:9990/task-center/schedules` confirmed the engine-health editor shows `30` seconds, timezone, and runtime limits, with no raw cron or config JSON.
- Visual inspection found no clipping or overlap, and the page reported no console errors.

## Remaining work

- Add a real-backend E2E case that changes each supported frequency mode and verifies the persisted schedule after reload.

## Known issues and risks

- Full-suite tests were not rerun for this narrow UI change; targeted Task Center and frequency coverage passed.
- The production build retains the pre-existing JavaScript chunk-size warning.
- Untracked `docs/AGENTS.md.bk` predates this task and remains untouched.

## Recommended next task

Add real-backend Playwright coverage for fixed-interval, daily-time, unsupported-rule preservation, and inspection-config preservation.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
