# Handoff

## Current Goal And Status

- Goal: fix the List System search placeholder being covered by the magnifier icon.
- Status: complete. Search inputs reserve explicit left space for the icon, so placeholder text starts after the icon at narrow and desktop widths.
- SSOT: `spec-v1.10.0`, commit `9f1d82047e043905af70eb3dbf96d04ccc686b1c`; `ssot` and `SSOT_VERSION` match.

## Completed This Session

- Migrated `/task-center/atomic` to `@/components/ui/list-system` with toolbar, search/status filter, checkbox selection, empty batch bar, page-local sequence, paired-arrow sorting, text row actions, URL/API 0-based pagination, visible 1-based page input, loading skeleton, empty state, and error state.
- Kept URL `page_num` and API `page_num` 0-based while converting only the visible page input to 1-based. Sequence is `rowIndex + 1` and restarts on each page; page sizes are `20 / 50 / 100`.
- Preserved the released `list_atomic_tasks` contract. API fields remain `keyword`, `status`, `page_num`, and `page_size`; local `sort` / `direction` are URL-only because the released operation has no sorting parameters. No batch business API was invented.
- Reused existing `Button`, `IconButton`, `Tooltip`, `DropdownMenu`, `Checkbox`, and `StatusBadge`; `table` size variants were added only where the List System needs compact controls. `SortableHeader` and `SequenceColumn` are provided by the new List System.
- Marked the Group/DAG/Schedule branch in `TaskCenter.tsx` and its `resourceTable` / `resourceRow` CSS as `LEGACY` cleanup targets. Removed unreferenced Legacy selectors `.task-table-bulk-actions`, `.task-run-table*`, `.task-select-cell`, `.task-center-layout`, and `.task-selected-count`. Kept shared `.task-actions` and `.table-sequence-cell` with inline legacy markers because unmigrated pages still use them.
- Added test cleanup and regression coverage for localized names, page-local sequence, selection/batch state, sorting URL state, visible 1-based pagination with 0-based API state, loading, and empty state.
- Updated `web/AGENTS.md` and `docs/frontend-ui-migration-plan.md` for the approved List System structure, page-local sequence, split visible/API pagination bases, and migration status.
- Confirmed application-list contract: `list_applications` supports `keyword`, `visibility`, `run_enabled`, `page_num`, and `page_size`; it has no sort or batch operation parameters. Local page sorting will remain URL-only and no selection column will be shown.
- Migrated `/applications/apps` to List System with URL query state, server-side keyword/status filters, current-page local sorting, page-local sequence, compact utility/primary actions, text row actions, pagination, loading, empty, and error states. Removed the old application-table renderer and its unreferenced CSS rules; marked the template list as `LEGACY`.
- Application-list focused verification passes: 3 files / 6 tests (including overview and template helper coverage).
- Fixed responsive pagination wrapping in `web/src/components/ui/list-system/list-system.module.css`: pagination controls and page jump are non-wrapping, mobile spacing and input/button dimensions are compact, and the control row uses an internal horizontal overflow fallback.
- Corrected `ListPagination` to display page `currentPage + 1` and convert entered visible pages back to 0-based callbacks; removed `sequenceOffset` so `SequenceColumn` always renders page-local `rowIndex + 1`.
- Removed the top `ResultSummary` slot from `ListPage` and its migrated page call sites; bottom `ListPagination` remains the single range/total summary surface.
- Added narrow-toolbar rules in `web/src/components/ui/list-system/list-system.module.css` so query controls and their search/filter children each occupy a full row below `920px`.
- Added the `pl-8` list-search composition and regression coverage so the Input utility padding cannot collapse the icon reservation.

## Files Added Or Modified

- Added `web/src/components/ui/list-system/` shared List System components, types, styles, barrel, and tests.
- Modified `web/src/components/ui/list-system/list-system.module.css` for narrow-screen pagination layout.
- Modified `web/src/components/ui/list-system/ListPagination.tsx`, `DataTable.tsx`, `SequenceColumn.tsx`, and migrated list tests for visible 1-based pages and page-local sequence.
- Modified `web/src/components/ui/list-system/ListPage.tsx`, `web/src/pages/TaskCenter.tsx`, and `web/src/pages/ApplicationPlatform.tsx` to remove duplicate top summaries; added regression assertions in both page tests.
- Modified `web/src/components/ui/list-system/list-system.module.css` for narrow search/filter row separation.
- Modified `web/src/components/ui/list-system/ListSearch.tsx` and `list-system.test.tsx` for magnifier spacing coverage.
- Modified `web/src/pages/TaskCenter.tsx`, `TaskCenter.test.tsx`, and `TaskCenter.module.css`.
- Added `web/src/pages/ApplicationPlatform.test.tsx` for application-list regression coverage.
- Modified `web/src/pages/ApplicationPlatform.tsx` and `web/src/pages/Applications.module.css`; removed the old application-list renderer and its dead CSS, while marking the template list branch `LEGACY`.
- Modified `web/src/styles/legacy/components.css` to remove dead selectors and mark retained compatibility selectors.
- Modified: `web/src/pages/ApplicationPlatform.test.tsx` added focused application-list regression coverage.
- Modified existing UI primitive variants and exports, `web/AGENTS.md`, `docs/frontend-ui-migration-plan.md`, `docs/HANDOFF.md`, and affected locale/common files from the List System implementation.
- Existing unrelated dirty changes in `ssot`, `SSOT_VERSION`, `demo/`, and `web/tsconfig.tsbuildinfo` remain user-owned and must not be reverted.

## Key Decisions

- `DataTable` owns selection, sequence, sorting, row layout, actions, and loading/empty/error placement. Business pages provide columns, data, query state, permissions, and operation callbacks.
- Sorting is current-page-only for atomic tasks and is never sent to the API.
- Application-list sorting is current-page-only and is never sent to `list_applications`; filters remain server-side according to the released contract.
- There is no cross-page selection or synthetic batch operation. “Select all filtered results” remains visibly disabled when the contract has no matching operation.
- Asset Library is explicitly out of scope. Do not combine atomic tasks with Group, DAG, Schedule, detail, or another domain list migration.

## API And Configuration

- No API path, request/response field, schema, permission, error code, business state, dependency, or runtime configuration was added or changed.
- The existing build runs `check:list-table-contract`; it passed after the migration.

## Verification

- Focused: `npx vitest run src/components/ui/list-system/list-system.test.tsx src/pages/TaskCenter.test.tsx src/pages/ApplicationPlatform.test.tsx` passed, 3 files / 17 tests.
- Full: `npm test` (72 files / 303 tests), `npm run lint`, `npm run build`, and `git diff --check` passed; the build includes TypeScript and the list-table contract check.
- Build guard: 172 source files and 1 built CSS file passed the list-table contract check. The existing large-chunk warning remains.
- Browser: `/task-center/atomic` passed at `1440 × 1000` and `390 × 844`; visible page input is 1-based while URL/API state remains 0-based, sorting persisted `sort=name&direction=asc`, selection showed the batch bar with filtered-all disabled, mobile table overflow stayed inside its scroll container, rows were `58px`, document overflow was `0`, and browser error logs were empty.
- Application list focused verification: `npx vitest run src/pages/ApplicationPlatform.test.tsx src/pages/ApplicationPlatform.template.test.ts src/pages/ApplicationOverview.test.tsx` passed, 3 files / 6 tests.
- Application list full verification passed: `npm run typecheck -- --pretty false`, `npm run check:i18n`, `npm run lint`, `npm test` (72 files / 303 tests), `npm run build`, and `git diff --check`. Build list-table contract check passed for 173 source files and 1 built CSS file; the existing large-chunk warning remains.
- Application browser verification passed at `1440 × 1000` and `390 × 844`: visible page input is 1-based, `sort=name&direction=asc` persisted, server filter query state was retained, desktop and document overflow were `0`, mobile overflow stayed inside the `1208px` table viewport, row actions remained text buttons, and browser error logs were empty.
- Pagination browser verification passed at `1440 × 1000` and `390 × 844`: desktop pagination height was `58px`; mobile control row height was `34px`; page prefix/input/total/jump/buttons stayed on one line and document overflow was `0`; browser error logs were empty.
- Page regression tests assert the migrated pages do not render `[data-slot="list-result-summary"]`; the bottom pagination range remains present.
- Browser verification of `/applications/apps` confirmed `list-result-summary` count `0`, `list-pagination` count `1`, and the bottom text still contains `第 1–1 项，共 1 项`.
- Narrow browser verification of `/task-center/atomic` at `407 × 278` confirmed search and filter rectangles do not overlap; the temporary viewport was reset afterward.
- Browser verification at `407 × 278` measured `32px` input left padding, a `6px` gap after the icon, and no placeholder/icon overlap; the temporary viewport was reset afterward.

## Outstanding Tasks

- Migrate the next approved business list one page at a time, starting with Application Platform templates only after a separate scope is confirmed.
- Migrate the next approved business list one page at a time to `@/components/ui/list-system`, preserving its released API, permissions, query base, and operations.
- After each migration, remove only verified dead selectors and keep the Legacy CSS budget non-increasing.
- Group/DAG/Schedule Task Center lists remain unmigrated and are explicitly marked `LEGACY`.
- Canvas built-in renderers, Asset selection/upload, loop form, group behavior, promptGroup normalization, and output previews remain future work; preserve existing bilingual `canvas.json` edits.

## Known Risks

- Unmigrated pages still depend on `list.tsx` and Legacy compatibility selectors. Their markers are cleanup guidance, not permission to delete shared selectors without a reference search.
- The worktree contains unrelated user changes; do not reset or revert them.
- The production build retains the known large-chunk warning.

## Recommended Next Step

Read `docs/frontend-ui-migration-plan.md`, choose the next approved business list, and migrate only that page to `@/components/ui/list-system`. Keep the completed `/task-center/atomic` and `/applications/apps` implementations, plus their `LEGACY` markers, intact.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
