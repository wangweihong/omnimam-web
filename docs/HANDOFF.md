# Handoff

## Current Goal And Status

- Goal: migrate the Task Center Schedule list to the same List System table used by Atomic Tasks, while preserving the released TaskSchedule contract and marking verified legacy CSS.
- Status: complete. `/task-center/schedules` uses the shared List System; Group/DAG remain separate legacy views.
- SSOT: `spec-v1.10.0`, commit `9f1d82047e043905af70eb3dbf96d04ccc686b1c`; `ssot` and `SSOT_VERSION` match.

## Current In-Progress Work

- None for this task. Group/DAG list migration is the next separate scope.

## Work Completed In This Session

- Read the required SSOT workflow, Task Center context/S1/S2 Schedule contracts, Web rules, and OmniMAM design-system rules.
- Migrated `/task-center/schedules` in `web/src/pages/TaskCenter.tsx` to `ListPage`, `ListToolbar`, `ListSearch`, `ListFilterBar`, `DataTable`, `ListPagination`, and shared Loading/Empty/Error states.
- Preserved server-side `keyword`, `status`, `execution_mode`, `page_num`, and `page_size` query behavior. URL/API pagination remains 0-based and visible page input remains 1-based.
- Preserved Schedule permissions and operations: run, pause, resume, delete, and system RECONCILE parameter editing. No batch action, API, field, state, permission, or error code was added.
- Added optional `rowActionVisibleCount` to `DataTable` so dense Schedule actions keep stable `58px` rows while overflow actions remain available.
- Updated Schedule regression tests for the shared table and row actions.
- Marked the remaining Group/DAG `resourceTable` and `resourceRow` CSS as `LEGACY` after reference search; Schedule no longer uses those selectors.
- Updated `docs/frontend-ui-migration-plan.md` and this handoff.
- Renamed the Schedule RECONCILE row action label from “编辑运行参数” to “编辑” in both locales; behavior is unchanged.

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
- Group/DAG legacy CSS remains because those views still reference it; it is marked for cleanup after their own migration.

## API, Schema, And Configuration

- No API path, request/response field, schema, permission, error code, dependency, or runtime configuration changed.
- The only shared UI API change is the optional `DataTable.rowActionVisibleCount` prop.

## Verification

- Focused: `npx vitest run src/components/ui/list-system/list-system.test.tsx src/pages/TaskCenter.test.tsx` passed, 2 files / 16 tests.
- Full: `npm test -- --run` passed, 72 files / 304 tests.
- Full `npm run lint`, `npm run build`, `npm run check:i18n`, and `git diff --check` passed. List Table contract check passed for 173 source files and 1 built CSS file.
- Browser: `/task-center/schedules` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, table overflow stayed inside the table viewport, rows were `58px`, search/filter controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- Known build warning: existing large chunk warning remains.

## Outstanding Tasks

- Migrate the Task Center Group and DAG lists in a separately approved task; preserve the completed Atomic Task and Schedule List System implementations.
- Remove the remaining Group/DAG legacy CSS only after their references are gone and a new migration is verified.

## Known Risks

- Unmigrated pages still depend on `list.tsx` and other Legacy compatibility selectors. Do not delete shared selectors without a new reference search.
- The worktree contains unrelated user changes listed above.

## Recommended Next Step

Read `docs/HANDOFF.md`, verify the current implementation, and continue with the next separately approved Task Center Group/DAG list migration. Preserve the completed Atomic Task and Schedule List System implementations.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
