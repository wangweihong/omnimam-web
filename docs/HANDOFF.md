# Handoff

## Current Goal And Status

- Goal: migrate the Task Center Group and DAG lists to the same List System table used by Atomic Tasks, while preserving released Task Center contracts and removing verified legacy CSS.
- Status: complete. `/task-center/atomic`, `/task-center/groups`, `/task-center/dags`, and `/task-center/schedules` use the shared List System with released Task Center contracts unchanged.
- SSOT: `spec-v1.10.0`, commit `9f1d82047e043905af70eb3dbf96d04ccc686b1c`; `ssot` and `SSOT_VERSION` match.

## Current In-Progress Work

- None for this task. The next list migration requires a separate scope.

## Work Completed In This Session

- Read the required SSOT workflow, Task Center context/S1/S2 Schedule contracts, Web rules, and OmniMAM design-system rules.
- Migrated `/task-center/schedules` in `web/src/pages/TaskCenter.tsx` to `ListPage`, `ListToolbar`, `ListSearch`, `ListFilterBar`, `DataTable`, `ListPagination`, and shared Loading/Empty/Error states.
- Preserved server-side `keyword`, `status`, `execution_mode`, `page_num`, and `page_size` query behavior. URL/API pagination remains 0-based and visible page input remains 1-based.
- Preserved Schedule permissions and operations: run, pause, resume, delete, and system RECONCILE parameter editing. No batch action, API, field, state, permission, or error code was added.
- Added optional `rowActionVisibleCount` to `DataTable` so dense Schedule actions keep stable `58px` rows while overflow actions remain available.
- Updated Schedule regression tests for the shared table and row actions.
- Marked the Group/DAG `resourceTable` and `resourceRow` CSS as `LEGACY` during migration, then removed those selectors after the references were gone; Schedule, Group, and DAG no longer use the old list shell.
- Updated `docs/frontend-ui-migration-plan.md` and this handoff.
- Renamed the Schedule RECONCILE row action label from “编辑运行参数” to “编辑” in both locales; behavior is unchanged.
- Confirmed the Group/DAG list scope: server-side keyword/status filters, 0-based URL/API pagination, localized names, progress/created-time display, and existing cancel/retry permissions remain unchanged.
- Migrated `/task-center/groups` and `/task-center/dags` to the shared List System with standard filters, pagination, loading/empty/error states, localized names, sequence columns, progress/created time, and text row actions.
- Removed the now-unused `resourceTable`, `resourceRow`, and list-only `actions` CSS after reference search; retained detail-page table styles and DAG structure warning styles.

## Files Modified

- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/i18n/locales/zh-CN/task-center.json`
- `web/src/i18n/locales/en-US/task-center.json`
- `web/src/pages/TaskCenter.module.css`
- `web/src/components/ui/list-system/DataTable.tsx`
- `docs/frontend-ui-migration-plan.md`
- `docs/HANDOFF.md`

Existing unrelated dirty changes in `ssot`, `SSOT_VERSION`, `demo/`, and `web/tsconfig.tsbuildinfo` remain user-owned and were not reverted.

## Key Decisions

- Schedule filters remain server-side according to the released `list_task_schedules` contract.
- Schedule rows have no selection column or synthetic batch operation because no released batch Schedule API exists.
- Schedule actions use one visible primary action plus the shared overflow menu to avoid row-height expansion.
- Group/DAG lists use no selection column because the released contract has no batch operation; cancel and retry remain individual actions.

## API, Schema, And Configuration

- No API path, request/response field, schema, permission, error code, dependency, or runtime configuration changed.
- The only shared UI API change is the optional `DataTable.rowActionVisibleCount` prop.

## Verification

- Focused: `npx vitest run src/pages/TaskCenter.test.tsx` passed, 1 file / 10 tests for Task Center lists and actions.
- Full: `npm test -- --run` passed, 72 files / 306 tests.
- Full `npm run lint`, `npm run build`, `npm run check:i18n`, and `git diff --check` passed. List Table contract check passed for 173 source files and 1 built CSS file.
- Browser: `/task-center/schedules` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, table overflow stayed inside the table viewport, rows were `58px`, search/filter controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- Browser: `/task-center/groups` and `/task-center/dags` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, `list-shell` count was `0`, table overflow stayed inside the table viewport, search/filter controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- Known build warning: existing large chunk warning remains.

## Outstanding Tasks

- Keep the completed Atomic Task, Group, DAG, and Schedule List System implementations intact for the next separately approved list migration.

## Known Risks

- Unmigrated pages still depend on `list.tsx` and other Legacy compatibility selectors. Do not delete shared selectors without a new reference search.
- The worktree contains unrelated user changes listed above.

## Recommended Next Step

Read `docs/HANDOFF.md`, verify the current implementation, and continue with the next separately approved list migration. Preserve the completed Atomic Task, Group, DAG, and Schedule List System implementations.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
