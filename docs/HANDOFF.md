# Project Handoff

## Current project goal

Expose released `spec-v1.7.11` TaskSchedule manual runs in the Task Center UI with confirmation, idempotency, feedback, refresh, and execution selection.

## Completed work in this session

1. Updated the Web SSOT pin from `spec-v1.7.9` to released `spec-v1.7.11`.
2. Regenerated the Task Center client, adding `run_task_schedule`, `TaskScheduleRunRequest`, trigger attribution fields, and related types.
3. Added “Run now / 立即执行” to schedule action menus for ACTIVE and PAUSED plans. Existing manage permission and SYSTEM-admin boundary remain authoritative.
4. Added a confirmation dialog and one UUID idempotency key per confirmed action intent.
5. On success, invalidated Task Center queries and navigated to the schedule detail with the returned `execution_id` selected.
6. Added bilingual action, confirmation, success, and failure copy.
7. Extended the development mock with manual execution creation, duplicate-key replay, overlap skip, trigger attribution, and history insertion.
8. Added interaction coverage for menu selection, confirmation, and UUID request body.
9. Built and deployed `frontend:d1ee1aa` to the local `omnimam-frontend` container on port 9990.
10. Fixed SYSTEM schedule actions being hidden because `/me` returns lowercase `admin`; shared admin-role detection now normalizes role casing and is regression-tested.

## Files added or modified

- `SSOT_VERSION`
- `ssot` submodule pin
- `web/src/shared/api/generated/task-center-client.ts`
- `web/src/shared/auth/features.ts`
- `web/src/shared/auth/features.test.ts`
- `web/src/App.tsx`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/i18n/locales/zh-CN/task-center.json`
- `web/src/i18n/locales/en-US/task-center.json`
- `web/scripts/task-center-mock.ts`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- The action stays in the existing compact schedule menu and uses a lucide CirclePlay icon.
- ACTIVE and PAUSED expose the action; COMPLETED and DELETED do not.
- One idempotency key belongs to one opened confirmation intent, so request retries cannot create a second execution.
- API response ScheduleExecution is authoritative for navigation and selected history, including `SKIPPED_OVERLAP` and `TRIGGER_FAILED`.
- The UI does not change schedule pause state or future trigger configuration locally.

## API, schema, or configuration changes

- Web consumes `POST /api/v1/task-schedules/{task_schedule_id}/run` with `{ idempotency_key }`.
- ScheduleExecution client types now require `trigger_source` and `triggered_by` and expose optional `idempotency_key`.
- No frontend dependency or production configuration change.

## Verification completed

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm test -- --run src/pages/TaskCenter.test.tsx`: 5/5 passed.
- `npm test -- --run src/shared/auth/features.test.ts src/pages/TaskCenter.test.tsx`: 10/10 passed after the lowercase-admin fix.
- `npm run build`: passed; the existing large-chunk warning remains.
- Full `npm test`: 115/116 passed; only the pre-existing AssetMediaViewer replay test failed.
- `http://127.0.0.1:9990/task-center/schedules` returns the new production bundle, and its Nginx API proxy returns MANUAL execution fields from the deployed backend.
- In-app browser visual verification could not be completed because the local URL was blocked after the preview connection reset; browser policy prohibited using an alternate automation route.

## Remaining work

- Complete desktop/mobile visual QA when the in-app browser can reconnect to the local preview.
- Add a real-backend E2E case for returned execution selection and a PAUSED user schedule.

## Known issues and risks

- `AssetMediaViewer > shows a central replay action when playback ends` remains red because the expected `Replay video` button is absent; Task Center does not touch that component.
- The production build retains the pre-existing JavaScript chunk-size warning.
- Untracked `docs/AGENTS.md.bk` predates this task and remains untouched.

## Recommended next task

Add Playwright coverage for ACTIVE, PAUSED, overlap, and success navigation against the deployed frontend/backend pair.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
