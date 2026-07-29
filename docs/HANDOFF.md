# Project Handoff

## Current goal and status

Style-governance Steps 13–15 are in progress on
`codex/style-legacy-migration-13-15`. The current task is to produce an
actionable inventory for both Legacy stylesheets, then migrate the shared
Toolbar, Panel, Card, EmptyState, LoadingState, ErrorState, and StatusBadge
styles one component per commit, followed by the Asset Library page and
AssetCard styles.

The mandatory SSOT workflow, `web/AGENTS.md`, OmniMAM design-system rules, and
the pinned released SSOT `spec-v1.7.13` have been read. Product semantics,
permissions, states, API/data contracts, user-visible copy, and existing visual
behavior must remain unchanged.

## Work completed in this session

### Step 13 Legacy inventory

1. Read the released Asset Library S1 product spec, OpenAPI, errors,
   permissions, and architecture reference from pinned SSOT `spec-v1.7.13`.
2. Audited both Legacy stylesheets by selector ownership, current caller,
   migration target, risk, priority, `!important`, hard-coded colors,
   radius/shadow, concrete font family, typography, and cross-page scope.
3. Added `docs/style-migration-inventory.md` with the executable Step 14 order,
   the Step 15 Assets ownership split, font-role handling, and deletion safety
   gates.
4. Created the repository-compliant branch
   `feature/style-legacy-migration-13-15`.
5. Committed the previously completed Steps 3–12 work as clean baseline
   `cfafecd` so each Step 14 component can be committed independently.

### Step 14 Toolbar

1. Added `web/src/components/ui/list-toolbar.module.css` in the `components`
   layer and moved the shared Toolbar, controls, leading, search, select-filter,
   and 900px/520px responsive rules into it without changing values.
2. Updated `ListToolbar`, `ListSearchField`, and `ListSelectFilter` to consume
   their local Module classes.
3. Added the standard `web/src/vite-env.d.ts` CSS Module type interface.
4. Removed all `.list-toolbar*`, `.list-search-field*`, and
   `.list-select-filter*` rules from Legacy; pagination/table rules remain.
5. Legacy CSS decreased from 10,396 to 10,326 lines (-70).

### Step 14 Panel

1. Added the polymorphic shared `Panel` with `div`, `aside`, and `section`
   element support plus `panel.module.css`.
2. Migrated every exact `.panel` caller in Dashboard, Providers, Provider
   Capabilities, and Application Platform while preserving semantic elements
   and all caller-owned business classes.
3. Removed `.panel` and `.panel h2` from Legacy. Legacy CSS decreased from
   10,326 to 10,318 lines (-8; cumulative -78).

### Step 14 Card

1. Audited the existing shadcn Card and all historical Card-like prefixes.
2. Moved the sole remaining global Card slot difference into the owning
   `CardTitle` call as an explicit local flex/gap class.
3. Removed the Provider Card title slot override from Legacy and extended the
   ownership test to reject every global Card slot override.
4. Lowered the committed Legacy components budget to 8,817 lines. Total Legacy
   is now 10,313 lines (Card -5; cumulative -83).
5. Left `.asset-card`, `.canvas-card`, and other domain-specific Card prefixes
   for their owning domain migrations.

### Step 14 EmptyState

1. Added the shared `EmptyState` with explicit `section`, `compact`, and `row`
   variants plus an `inTable` border contract in
   `web/src/components/ui/empty-state.tsx` and its local CSS Module.
2. Replaced every `.task-empty-row`, `.empty-state`, and
   `.empty-state.compact` caller without changing its condition, text, or
   surrounding business flow.
3. Removed `.task-empty-row` and `.empty-state.compact` from Legacy and added
   ownership regression coverage. `.empty` remains because its only live
   source caller is an AI Chat button modifier, not a shared empty state.
4. Browser verification caught a utilities-layer collision when the historical
   `table-row` class was initially retained. The final API uses `inTable`
   instead and preserves the old block display, 28px padding, centered text,
   and semantic top border without `!important`.
5. Legacy CSS decreased from 10,313 to 10,306 lines (-7; cumulative Step 14
   reduction -90).

### Step 14 LoadingState

1. Added `LoadingState` as a composition of EmptyState so section, compact,
   row, and table geometry remain single-owned.
2. Migrated all loading-specific EmptyState branches in the shared tables and
   Application Platform/Workflows callers without changing conditions or text.
3. Replaced `.task-loading-row` with the explicit `withIndicator` Module
   contract and removed the Legacy rule.
4. Legacy CSS decreased from 10,306 to 10,300 lines (-6; cumulative Step 14
   reduction -96).

### Step 14 ErrorState

1. Added shared ErrorState and moved the exact historical feedback colors into
   semantic feedback Tokens without changing values.
2. Kept `ApiErrorView` as the compatibility API and preserved every caller's
   error condition, title, message, technical detail, and placement.
3. Replaced the Provider complex parent override with explicit caller layout
   utilities and removed all `.error-box*` Legacy rules.
4. Legacy CSS decreased from 10,300 to 10,289 lines (-11; cumulative Step 14
   reduction -107).

### Step 14 StatusBadge

1. Added the UI-owned StatusBadge with CVA tones while preserving the complete
   existing status-to-tone mapping.
2. Added explicit `label` and `tone` inputs for the historical `ON` label and
   schedule health result mapping without changing visible copy.
3. Removed every exact `.status*` dependency plus the unreferenced
   `.status-pill*` rules; hidden scoped flex/fit-content differences moved to
   their callers.
4. Legacy CSS decreased from 10,289 to 10,252 lines (-37; cumulative Step 14
   reduction -144).

### Step 15 AssetCard

1. Added `asset-card.module.css` and migrated AssetBrowser item styles for
   list/small/large cards, focus/selection, thumbnails, warning state, title
   overlay, fallbacks, and hover-preview framing.
2. Replaced CSS-class test selectors with stable `data-slot` and
   `data-view-mode` contracts; all 15 AssetBrowser interaction tests pass.
3. Deleted the migrated Legacy rules plus unreferenced tile
   action/copy/format/select rules after exact source search.
4. Added semantic Asset selection Tokens while preserving exact values.
5. Legacy CSS decreased from 10,252 to 10,087 lines (-165; cumulative Step 15
   reduction -165).

### Step 15 AssetBrowser

1. Added `asset-browser.module.css` and migrated the virtual scroll container,
   rows/spacer, list and compact columns, sticky header, sort controls,
   loading/empty state, incremental-loading footer, retry control, selection
   marquee, and 600px/640px responsive rules.
2. Replaced styling-dependent test and context-menu selectors with stable
   `data-slot` contracts; all 15 AssetBrowser interaction tests pass.
3. Removed the migrated rules plus the now-unreferenced
   `.collection-asset-list-columns`, `.collection-grid-sort-header`, and
   `.collection-grid-select-all` compatibility rules after exact source search.
4. Preserved `.asset-browser-state` in Legacy because
   `AssetCollections.tsx` still has three live callers.
5. Added semantic selection-marquee background/shadow Tokens while preserving
   the exact existing values.
6. Legacy CSS decreased from 10,087 to 9,960 lines (-127; cumulative Step 15
   reduction -292).

1. Audited every global first-batch `[data-slot]` rule and active scoped
   `button`, `input`, and `textarea` override against its real callers.
2. Added explicit CVA differences while preserving all default variants:
   - Button: `danger`; `panel` media surface.
   - Input: `toolbar`, `compact`, `panel`.
   - Textarea: `code`; `compact` size. Default remains `--font-ui`.
   - SelectTrigger: `toolbar`; `compact` size.
   - DialogContent: `panel`.
   - DropdownMenuItem: `danger`.
   - Tooltip: no global business override existed, so no variant was added.
3. Migrated shared list controls, workflow inline controls, Application
   Platform settings, Asset Library viewer/search controls, Task Center DAG
   filters, standard 768px dialogs, and dangerous actions to the explicit API
   or caller-owned utilities.
4. Scoped the remaining Provider/AI Chat native setting controls with
   `legacy-native-controls`, preventing shadcn Input/Textarea from inheriting
   the historical native-control rules.
5. Added three semantic dark-media control roles for surface, text, and border.
   No new hard-coded font family or font resource/loading change was made.
6. Removed all 24 first-batch global `[data-slot]` occurrences. The 11 remaining
   global occurrences belong only to out-of-scope Tabs/Card primitives.
7. Added CVA/default-font contract tests and a filesystem-backed ownership test
   that rejects first-batch global slot overrides, Legacy line growth, and
   `!important` growth.
8. Kept the Node-only ownership test outside the browser TypeScript project at
   `web/tests/style-ownership.test.ts`; Vitest now discovers both `src/` and
   `tests/` test files.
9. Updated the style audit and migration plan with the final Step 12 metrics.
10. Verified representative production rendering in the local browser:
    default controls keep their prior size/UI font; panel Input is 38px;
    panel Dialog is 768px/85vh; danger Button keeps the prior danger surface.

The same worktree also contains the previously completed style-governance
Steps 3–11: the single global entry and cascade layers, Legacy relocation,
ownership documentation, font-role reservation, Tailwind font mapping,
foundation tokens, and business semantic visual tokens.

## Current in-progress work

- All seven required Step 14 shared components are committed independently and
  in the requested order.
- Step 15 Asset Library migration is in progress. The pinned released SSOT was
  reconfirmed as `spec-v1.7.13` / `52fae755…` with no submodule drift.
- The worktree contains the validation-generated
  `web/tsconfig.tsbuildinfo` change, which must not be included in the
  component commit.
- AssetCard implementation and verification are complete and committed as
  `825f67d`.
- AssetBrowser implementation and verification are complete and ready for its
  independent Step 15 milestone commit.
- The remaining `.asset-browser-state` Legacy rule has exactly three
  `AssetCollections.tsx` callers and must stay until that out-of-scope page is
  migrated.
- Last successful action: focused ownership/AssetBrowser tests (18 tests),
  typecheck, exact reference searches, and `git diff --check` passed at the new
  8,464-line `components.css` budget.
- Exact next action: rerun final full validation, commit AssetBrowser without
  `web/tsconfig.tsbuildinfo`, then migrate the Assets page shell and toolbar
  into `AssetsPage.module.css`.

## Files added, moved, or modified

### Step 12 primitive contracts and tests

- `web/src/components/ui/button.tsx`
- `web/src/components/ui/input.tsx`
- `web/src/components/ui/textarea.tsx`
- `web/src/components/ui/select.tsx`
- `web/src/components/ui/dialog.tsx`
- `web/src/components/ui/dropdown-menu.tsx`
- `web/src/components/ui/primitive-style-variants.test.tsx`
- `web/tests/style-ownership.test.ts`
- `web/vitest.config.ts`
- `web/src/vite-env.d.ts`

### Step 14 shared-component migration

- `web/src/components/ui/empty-state.module.css`
- `web/src/components/ui/empty-state.test.tsx`
- `web/src/components/ui/empty-state.tsx`
- `web/src/components/ui/error-state.module.css`
- `web/src/components/ui/error-state.test.tsx`
- `web/src/components/ui/error-state.tsx`
- `web/src/components/ui/loading-state.module.css`
- `web/src/components/ui/loading-state.test.tsx`
- `web/src/components/ui/loading-state.tsx`
- `web/src/components/ui/status-badge.module.css`
- `web/src/components/ui/status-badge.test.tsx`
- `web/src/components/ui/status-badge.tsx`
- `web/src/components/ui/list-toolbar.module.css`
- `web/src/components/ui/list.tsx`
- `web/src/components/ui/panel.module.css`
- `web/src/components/ui/panel.tsx`
- `web/src/components/ui/index.ts`
- `web/src/pages/Dashboard.tsx`
- `web/src/pages/ProviderCapabilities.tsx`
- `web/src/pages/Providers.tsx`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/pages/Assets.tsx`
- `web/src/components/ui/application-run-artifact-table.tsx`
- `web/src/components/ui/asset-card.module.css`
- `web/src/components/ui/asset-browser.component.test.tsx`
- `web/src/components/ui/asset-browser.tsx`
- `web/src/components/ui/asset-table.tsx`
- `web/src/components/ui/comfy-workflow-template-configurator.tsx`
- `web/src/components/ui/dag-run-workbench.tsx`
- `web/src/components/ui/engine-instance-table.tsx`
- `web/src/components/ui/provider-capability-selector-dialog.tsx`
- `web/src/components/ui/task-schedule-detail.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/components/ui/provider-capability-detail-panel.tsx`
- `web/tests/style-ownership.test.ts`

### Step 12 callers

- `web/src/components/ui/asset-batch-collection-dialog.tsx`
- `web/src/components/ui/asset-delete-dialog.tsx`
- `web/src/components/ui/asset-editor-workspace.tsx`
- `web/src/components/ui/asset-markdown-workspace.tsx`
- `web/src/components/ui/asset-media-viewer.tsx`
- `web/src/components/ui/asset-rename-dialog.tsx`
- `web/src/components/ui/asset-viewer.tsx`
- `web/src/components/ui/collection-workspace.tsx`
- `web/src/components/ui/dag-run-observability.tsx`
- `web/src/components/ui/dag-run-workbench.tsx`
- `web/src/components/ui/list.tsx`
- `web/src/components/ui/provider-capability-detail-panel.tsx`
- `web/src/components/ui/workflow-canvas.tsx`
- `web/src/pages/AIChat.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/pages/AssetCollections.tsx`
- `web/src/pages/Assets.tsx`
- `web/src/pages/CanvasEditor.tsx`
- `web/src/pages/Canvases.tsx`
- `web/src/pages/Providers.tsx`
- `web/src/pages/TaskCenter.tsx`

### Style system and documentation in the current worktree

- `web/src/styles/index.css`
- `web/src/styles/fonts.css`
- `web/src/styles/tokens.css`
- `web/src/styles/theme.css`
- `web/src/styles/base.css`
- `web/src/styles/vendor.css`
- `web/src/styles/layout/index.css`
- `web/src/styles/legacy/components.css`
- `web/src/styles/legacy/ai-chat.css`
- `web/src/styles/README.md`
- `web/src/main.tsx`
- `web/src/components/ui/asset-structure-view.tsx`
- `web/src/components/ui/comfy-workflow-graph.tsx`
- `web/scripts/check-base-tokens.mjs`
- `web/scripts/check-semantic-visual-tokens.mjs`
- `web/scripts/check-tailwind-font-tokens.mjs`
- `web/package.json`
- `web/AGENTS.md`
- `docs/style-system-audit.md`
- `docs/style-migration-inventory.md`
- `docs/frontend-ui-migration-plan.md`
- `docs/HANDOFF.md`

Historical paths removed or moved in the current worktree:

- `web/src/styles/app.css`
- `web/src/styles/components.css`
- `web/src/styles/layout.css`
- `web/src/pages/AIChat.css`

`AGENTS.md` and `web/tsconfig.tsbuildinfo` also have pre-existing/current
worktree changes; do not overwrite them without reviewing ownership.

## Key architectural and design decisions

- `web/src/styles/index.css` remains the only application-level global CSS
  import and owns the fixed
  `theme/base/vendor/legacy/layout/components/pages/utilities` order.
- `components.css` and AI Chat CSS remain compatibility-only Legacy assets.
  Legacy lines and rules may only decrease.
- Reusable primitive differences use CVA. Page/business-only geometry stays at
  the caller and is not added to shared primitive defaults.
- `danger` is the explicit dangerous-action name for Button and
  DropdownMenuItem in this batch.
- `panel` Dialog preserves the existing 768px/85vh form-dialog contract.
- Ordinary Input/Textarea/Select use the UI font role. Only explicit
  machine-readable Textarea callers use `code`/`--font-code`.
- Tooltip received no unnecessary variant because no global Tooltip business
  override was found.

## API, schema, dependency, configuration, and visual changes

- API/schema/data/permission/status/business-flow changes: none.
- User-visible copy changes: none.
- New runtime dependency: none.
- Test configuration: Vitest additionally includes
  `tests/**/*.test.{ts,tsx}`.
- Step 12 visual changes: none intended or observed in representative
  production-browser checks.
- Font resources, `unicode-range`, preload, variable-font selection, sizes,
  weights, and line heights: unchanged.

## Final Step 12 metrics

- Legacy CSS: 10,480 → 10,396 lines (-84).
  - `legacy/components.css`: 8,984 → 8,900.
  - `legacy/ai-chat.css`: 1,496 → 1,496.
- CSS `!important`: 35 → 32 (-3).
- Hard-coded CSS color declarations: 471 → 463 (-8).
  - Legacy hard-coded colors: 419 → 411.
- Direct concrete `font-family` declarations: 8 → 8 (0).
- Global `[data-slot]` occurrences: 35 → 11 (-24).
- First-batch global `[data-slot]` occurrences: 24 → 0.

## Verification performed

- Toolbar `npm run typecheck`: passed after adding the standard Vite CSS Module
  type declaration.
- Toolbar `npm test`: 41 files, 181 tests passed.
- Toolbar `npm run check:i18n`, `check:font-tokens`, `check:base-tokens`, and
  `check:semantic-tokens`: passed.
- Toolbar `npm run build`: passed; existing large-chunk warning remains.
- Toolbar exact Legacy selector search and `git diff --check`: passed.
- Local production preview on the Canvases list confirmed the Module-owned
  toolbar computes to the previous flex/wrap, 8px/16px gap, 8px/12px padding,
  1px semantic border, and 520px flexible controls contract.
- Panel `npm run typecheck`, `npm test` (41 files/181 tests), all token/i18n
  checks, and `npm run build`: passed.
- Panel exact selector search and `git diff --check`: passed.
- Local production preview confirmed the prior 20px padding, semantic
  background/border, 8px radius, shadow, and 16px heading/14px bottom margin in
  light theme; dark theme resolved the same component contract through dark
  semantic tokens. The original light theme preference was restored.
- Card `npm run typecheck`, `npm test` (41 files/181 tests), all token/i18n
  checks, and `npm run build`: passed.
- Card global slot search and `git diff --check`: passed.
- Provider Capability production preview confirmed the owning CardTitle still
  computes to flex, centered items, and an 8px gap; typography remains owned by
  the existing Card size contract.
- EmptyState `npm run typecheck`: passed.
- EmptyState `npm test`: 42 files, 184 tests passed.
- EmptyState `npm run check:i18n`, `check:font-tokens`,
  `check:base-tokens`, and `check:semantic-tokens`: passed.
- EmptyState `npm run build`: passed; existing large-chunk warning remains.
- EmptyState exact Legacy selector search and `git diff --check`: passed.
- Production-browser checks confirmed table row empty state computes to block,
  28px padding, centered text, and a 1px semantic top border in light and dark
  themes. The original light theme preference was restored.
- LoadingState `npm run typecheck`: passed.
- LoadingState `npm test`: 43 files, 185 tests passed.
- LoadingState all i18n/Token checks and `npm run build`: passed.
- Production-browser transient loading check confirmed display flex, centered
  alignment, 8px gap, and inherited 28px row padding.
- ErrorState `npm run typecheck`, `npm test` (44 files/186 tests), all
  i18n/Token checks, and `npm run build`: passed.
- ErrorState production-browser checks confirmed exact historical geometry and
  colors in light and dark themes; light was restored.
- StatusBadge `npm run typecheck`, `npm test` (45 files/188 tests), all
  i18n/Token checks, and `npm run build`: passed.
- StatusBadge production-browser checks confirmed exact Legacy badge geometry
  and light/dark tone colors; light was restored.
- AssetCard `npm run typecheck`, `npm test` (45 files/188 tests), all
  i18n/Token checks, and `npm run build`: passed.
- AssetCard production-browser checks covered all three views, exact small and
  large dimensions, selection, and light/dark; light/list state was restored.
- `npm run typecheck`: passed.
- Focused Step 12 tests: 2 files, 4 tests passed.
- `npm test`: 41 files, 181 tests passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run check:font-tokens`: passed.
- `npm run check:base-tokens`: passed (73 canonical tokens, 38 aliases).
- `npm run check:semantic-tokens`: passed (25 documented roles).
- `npm run build`: passed; the existing large-chunk warning remains.
- Task-scoped `git diff --check`: passed.
- Read-only AST audit confirmed the final line, selector, `!important`, color,
  and font-family metrics above.
- Local production preview confirmed default, `panel`, and `danger` computed
  styles and logged no application errors. Only the Codex Electron
  development CSP warning was present.

The repository currently has no ESLint command, Stylelint command, or general
style-audit command/configuration, so those commands were not available to run.

## Outstanding tasks

1. Complete and independently commit the AssetBrowser local-style migration.
2. Migrate the remaining Step 15 Assets page shell, toolbar, states, details
   panel, and responsive styles without changing behavior or visible copy.
3. Remove only Legacy rules whose complete caller set has migrated; preserve
   and document any cross-page CollectionWorkspace compatibility rules.
4. Run the repository's available typecheck, lint/stylelint, tests, build, and
   style-audit commands, then refresh final style metrics and this handoff.
5. Add Stylelint, reproducible style-audit commands, Legacy anti-growth, and CI
   gates if they are not already introduced by the time Steps 13–15 complete.
6. Keep font-resource replacement, unicode ranges, preload, variable-font
   selection, and bulk typography changes for a dedicated later task.

## Known issues and risks

- Legacy currently contains 9,960 lines and 32 `!important`; final hard-coded
  color/font and global-slot metrics must be refreshed after Step 15 completes.
- `legacy/components.css` still mixes shared primitives, multiple domains,
  responsive rules, and third-party overrides.
- Video.js and react-zoom-pan-pinch retain runtime-injected vendor selectors
  outside the static layer pipeline.
- Production build still reports the pre-existing large-chunk warning.
- `web/tsconfig.tsbuildinfo` is modified by TypeScript/build validation and
  should be reviewed according to repository policy before commit.

## Exact recommended next step

Commit the validated AssetBrowser milestone without
`web/tsconfig.tsbuildinfo`, then migrate the Assets page shell and toolbar into
`AssetsPage.module.css`.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
