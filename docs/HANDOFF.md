# Handoff

## Current Goal And Status

- Active goal: migrate exactly one visual unit from `demo/new-laytou.html`: the Task Center domain overview.
- Status: complete. `/task-center` now uses the existing Demo-derived domain components while preserving the existing Task Center list/detail routes, APIs, permissions, state, and task operations.
- Previous diagnosis: the shared management-list display anomaly is caused by Tailwind utility collisions with legacy `.table` and `.table-row`; no list-fix implementation has started.
- Previous outstanding goal: implement specialized Canvas UI for six system built-in nodes after the required SSOT release. Video preview screen fitting and fullscreen verification are complete.

## Completed This Session

- Added the Task Center domain overview using the existing Demo-derived domain hero, submodule, summary, recent-content, work-item, progress, theme, and responsive components without adding CSS.
- Added permission-filtered links to the existing running/all/failed atomic-task views, task groups, DAG groups, and schedules; existing list/detail URLs and task operations remain unchanged.
- Connected the overview to released `list_atomic_tasks` queries for recent tasks and RUNNING/PENDING/FAILED totals. “Completed today” remains unavailable because the released list contract does not expose a completion-time aggregate.
- Added a `/task-center` overview route while preserving legacy `/task-center?view=...` redirects and added the overview to domain navigation and shortcuts.
- Added bilingual Task Center overview copy and focused regression coverage.
- Kept the Shell breadcrumb as non-heading text on `/task-center`, leaving the Demo-derived Hero as the page's single `h1`.
- Added the Application Platform domain overview at `/applications/overview`, reusing the Demo-derived domain hero, submodule grid, summary, recent-content, work-item, progress, theme, and responsive shell components without adding CSS.
- Added permission-filtered overview cards for applications, templates, workflows, provider capabilities, and engines; existing Application Platform URLs remain unchanged.
- Connected the overview to the released `list_applications` API for total and recent application data. Summary values without released aggregate support remain unavailable instead of using Demo placeholder numbers.
- Added a `?create=1` entry that opens the existing application create dialog and then removes the query parameter.
- Added bilingual overview and navigation copy plus focused overview regression coverage.
- Read the SSOT product workflow, Web rules, and OmniMAM design-system skill.
- Identified the generic Canvas palette/editor, existing Asset upload/preview components, and existing dirty Canvas locale files that must be preserved.
- Fixed Video.js retaining the source `854 × 480` dimensions on initial asset-detail entry instead of fitting the full preview workspace.
- Committed the video fit implementation and regression test as `08b3caa` (`fix(web): fit video preview to workspace`); unrelated dirty worktree changes were not staged.
- Committed the image screen-fit and realtime zero-cursor recovery fixes as `66860e9` (`fix(web): handle image fitting and realtime cursor reset`); SSOT and untracked Demo changes were not staged.
- Added container-driven player sizing with `ResizeObserver`; the player now follows preview panel and viewport resizes while the video remains proportionally contained.
- Added a regression test for player sizing and observer cleanup, preserving the pre-existing image fit changes in the same files.
- Started a real-backend Vite service at `http://127.0.0.1:4174` for verification.
- Committed the previously completed Dashboard, domain overview, and domain navigation migration separately as `486b8d4` (`feat(web): migrate dashboard and domain navigation`); it is no longer part of the dirty worktree.
- Updated Web `ssot` and `SSOT_VERSION` to local released tag `spec-v1.10.0` at `9f1d82047e043905af70eb3dbf96d04ccc686b1c`.
- Reproduced the list failure on `http://127.0.0.1:9990` for Artifact, recycle-bin, provider-capability, and Canvas management pages.
- Confirmed the compiled CSS contains legacy `.table`/`.table-row` rules followed by Tailwind utilities `.table{display:table}` and `.table-row{display:table-row}`; the later `utilities` layer wins over the intended legacy block/grid layout.
- Confirmed this is a shared CSS class collision rather than an API or data-volume defect. The affected API calls all returned HTTP 200 with valid item counts.
- Used a browser-only diagnostic override to restore `.table` to block and `.table-row` to grid; row heights immediately normalized across the reported pages.

## In Progress

- No Task Center overview work remains in progress.
- No Application Platform overview work remains in progress.
- No list-fix implementation has started.
- Canvas built-in-node Web implementation has not started.

## Files Added, Modified, Renamed, Or Removed

- Added: `web/src/pages/TaskCenterOverview.tsx`.
- Added: `web/src/pages/TaskCenterOverview.test.tsx`.
- Added: `web/src/pages/ApplicationOverview.tsx`.
- Added: `web/src/pages/ApplicationOverview.test.tsx`.
- Modified: `web/src/App.tsx`.
- Modified: `web/src/pages/ApplicationPlatform.tsx`.
- Modified: `web/src/shared/query-keys.ts`.
- Modified: `web/src/i18n/locales/zh-CN/application-platform.json`.
- Modified: `web/src/i18n/locales/en-US/application-platform.json`.
- Modified: `web/src/i18n/locales/zh-CN/common.json`.
- Modified: `web/src/i18n/locales/en-US/common.json`.
- Modified: `web/src/i18n/locales/zh-CN/task-center.json`.
- Modified: `web/src/i18n/locales/en-US/task-center.json`.
- Modified: `docs/HANDOFF.md`.
- Modified: `docs/frontend-ui-migration-plan.md`.
- Modified: `web/tsconfig.tsbuildinfo`.
- Existing unrelated SSOT, handoff, and untracked Demo changes remain outside commits `486b8d4` and `66860e9`.

## Key Architectural Or Design Decisions

- `demo/new-laytou.html` is the visual SSOT. This task reuses the already migrated `DomainPage`, `DomainHero`, `SubmoduleCard`, summary, recent-content, token, theme, and responsive shell implementation instead of creating a second visual system.
- Keep `/applications/apps` and every existing Application Platform route unchanged. Add `/applications/overview` as the domain overview route and permission-filter its cards/actions using the existing `/api/v1/me` permission facts.
- Reuse the existing Canvas editor and Asset resource/upload controls; add renderer dispatch rather than a second editor state source.
- `promptGroup` is hidden from the palette and automatically inserted/collapsed by edge editing.
- Group deletion preserves member nodes; output previews use Artifact/Asset derived media rather than original heavy content.
- Video.js dimensions are synchronized from the runtime preview container because its unlayered dynamic source-dimension rule otherwise overrides the layered `vjs-fill` CSS.
- Recommended list repair: replace the collision-prone generic `table` and `table-row` class contract with project-owned names in shared list markup/CSS. Do not rely on `!important` or a one-page override because at least 13 TSX files use the shared class pattern.

## API, Schema, Dependency, Or Configuration Changes

- Added no API, schema, dependency, permission, error-code, business-state, or runtime-configuration changes. `/task-center` is now the domain overview; legacy `/task-center?view=...` redirects and all concrete Task Center list/detail URLs remain available.
- Planned: regenerate/adjust client types for `compile_time` and `compiler_key` after updating to released `spec-v1.10.0`.
- No new frontend dependency or private API contract is planned.
- The video fix changes only runtime geometry; no media API, schema, permission, error code, or playback semantics changed.

## Verification

- Task Center overview focused test passed: 1 file / 3 tests.
- Task Center overview `npm run typecheck`, `npm run check:i18n`, and `git diff --check` passed.
- Full Vitest passed: 70 files / 287 tests.
- `npm run lint` and `npm run build` passed; build retains only the known large-chunk warning.
- Chromium checks passed at `1440 × 1000` in light Chinese and collapsed dark English, and at `390 × 844` in mobile light Chinese. Each page had one `h1`, six cards, four summary rows, three recent items, no horizontal overflow, no console/page errors, and no failed HTTP responses.
- Sidebar geometry matched the Demo at `278px` expanded and `84px` collapsed; the mobile drawer opened at `276px`. Mobile cards rendered at `328 × 76px`, and all recent items remained reachable through `.workspace-content` scrolling.
- Direct Demo comparison confirmed the same desktop content width (`1118px`), hero padding/radius (`28px`), columns (`734.656px / 367.344px`, `16px` gap), card size (`344.328px × 76px`), and six/four/three submodule-summary-recent structure.
- Application overview focused test passed: 1 file / 3 tests.
- Application overview `npm run typecheck`, `npm run check:i18n`, JSON parsing, and `git diff --check` passed.
- Full Vitest passed: 69 files / 284 tests.
- `npm run lint` and `npm run build` passed; build retains only the known large-chunk warning.
- Real Chromium checks passed at `1440 × 1000` in light Chinese and dark English, and at `390 × 844` in mobile light Chinese. No console errors, failed HTTP responses, duplicate H1, or horizontal overflow were observed.
- Sidebar geometry matched the Demo at `278px` expanded and `84px` collapsed; the mobile drawer opened at `276px` and all overview content remained reachable through `.workspace-content` scrolling.
- The existing application create dialog opened from the overview, removed `?create=1`, rendered at approximately `752 × 380`, and had no horizontal overflow.
- Performed: current worktree/pin review and relevant implementation entrypoint discovery.
- Video verification: focused test passed (1 file / 11 tests), `npm run typecheck`, `npm run lint`, `npm run build`, and `git diff --check` passed; build retains only the known large-chunk warning.
- Image/realtime verification for `66860e9`: focused tests passed (2 files / 16 tests), full Vitest passed (68 files / 281 tests), `npm run typecheck`, `npm run build`, and `git diff --check` passed; build retains only the known large-chunk warning.
- Chromium real-page verification passed: viewer/player were both `594 × 492` at a `1280 × 720` viewport and both `914 × 772` after resizing to `1600 × 1000`.
- Chromium fullscreen verification passed: the fullscreen control was visible, the player covered `1440 × 900`, exited back to the workspace size, and produced no console errors.
- Real-page list diagnosis: Artifact returned 3 items but rendered each row at `170.5px`; recycle bin returned 20 items and rendered each at `125.5px`; provider capabilities returned 9 items and rendered each at `174.5px`.
- Browser-only control measurement after restoring the intended display modes: Artifact, recycle-bin, and provider-capability rows all rendered at `70px`; Canvas row rendered at `60px`.
- Compiled-style inspection verified `.table` computes to `display: table` and `.table-row` computes to `display: table-row`; no console or page errors were observed.

## Outstanding Tasks

- Continue Task Center migration with one list page only; do not combine atomic tasks, task groups, DAG groups, or schedules in one task.
- Implement built-in renderers, Asset selection/upload, loop form, group behavior, promptGroup normalization and output previews.
- Preserve and merge existing bilingual `canvas.json` edits.
- Rename the shared legacy `table`/`table-row` class contract, update all consumers and CSS selectors, and add a regression check that asserts the built stylesheet cannot remap list rows to native table display modes.
- Run focused component tests, full typecheck/lint/build, and real desktop/mobile list layout checks after the rename.

## Known Issues And Risks

- The worktree still contains unrelated user changes; especially the uncommitted released SSOT pin update and untracked `demo/` must not be reverted.
- The Vite development mock can transiently show the existing realtime reconnect banner after its SSE stream ends; Task Center overview requests, console checks, and rendered data remain successful.
- The video screen-fit investigation is complete; the unrelated Dashboard/domain migration is already preserved in commit `486b8d4`.
- The existing production build has a known large-chunk warning.
- Tailwind utilities are intentionally last in the declared cascade order, so increasing selector specificity inside the earlier `legacy` layer will not solve the collision. A durable fix must remove the utility-name collision or move the owned display contract to an appropriate later layer.

## Recommended Next Step

Migrate `/task-center/atomic` as the next single Task Center visual unit. Preserve its current query parameters, API calls, permissions, actions, pagination, and task navigation; do not migrate another list or detail page in the same task.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
