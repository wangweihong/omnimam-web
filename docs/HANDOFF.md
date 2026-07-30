# Project Handoff

## Current goal and status

Migrate the Asset Library workspace at `/assets/library` together with its
Collections workspace at `/assets/collections` from global Legacy CSS
ownership to an Asset Library page-family CSS Module while preserving behavior
and visual output. Asset detail, Artifacts, Recycle Bin, and other modules are
out of scope.

Status: complete. The scoped implementation, full automated verification, and
requested desktop browser verification are complete.

## Work completed in this session

- Read `skills/ssot-product-workflow/SKILL.md`, `web/AGENTS.md`, and the
  OmniMAM design-system skill.
- Confirmed the pinned SSOT commit matches `SSOT_VERSION` at
  `d941878d9d32c023e4e1b6fa06693a57bf48afc3` (`spec-v1.8.1`).
- Read `ssot/GLOBAL_CONTEXT.md`, `ssot/CONTEXT_MAP.md`, the Asset Library
  domain context, and relevant Asset Library S1 sections for statuses,
  search/filtering, deletion, frontend behavior, and stable business rules.
- Classified the task as a behavior-preserving page style migration. No API,
  permission, business-state, data-flow, or font-resource change is allowed.
- Inspected both page implementations, their rendered component boundaries,
  every relevant Legacy selector, and all call sites.
- Added `AssetLibrary.module.css` for the two allowed workspaces and replaced
  their page-owned global class names.
- Added an explicit reusable `Button` selected CVA variant for the shared
  Asset Library filter state.
- Moved narrow-screen shell integration to the layout owner and removed the
  two Legacy `:has(...)` page probes.
- Deleted 274 Legacy CSS lines and lowered only the affected style-audit
  baseline budgets.

## Current in-progress work

- None for this task.

Last successful action: desktop light/dark browser verification passed for the
Asset Library and Collections workspaces, including loading, empty, selected,
disabled/read-only, and collection-not-visible states.

## Files added, modified, renamed, or removed

- Added: `web/src/pages/AssetLibrary.module.css`.
- Modified: `web/src/pages/Assets.tsx`,
  `web/src/pages/AssetCollections.tsx`, `web/src/components/ui/button.tsx`,
  `web/src/App.tsx`, `web/src/styles/layout/index.css`,
  `web/src/styles/legacy/components.css`, `web/src/styles/tokens.css`,
  `web/src/styles/theme.css`, `web/scripts/style-audit-baseline.json`, and
  `docs/HANDOFF.md`.
- No file was renamed or removed. Generated `tsconfig.tsbuildinfo` churn from
  verification was restored after the successful checks.

## Key architectural or design decisions

- Scope is the `Assets` component in `web/src/pages/Assets.tsx` and
  `AssetCollectionsPage` in `web/src/pages/AssetCollections.tsx`, per the
  user's explicit addition of Collections. Other exports from `Assets.tsx`
  remain out of scope.
- Use one shared page-family Module for the two allowed workspaces because they
  share filter, footer, summary, and card-size styles. Do not duplicate those
  declarations in separate page Modules.
- Keep `collection-workspace.tsx` component-owned browser, tree, dialog, and
  quick-detail selectors out of this migration.
- Move only the route-aware narrow-screen shell integration to the existing
  layout owner; remove the Legacy `:has(...)` page probes it replaces.
- Preserve all existing font sizes, weights, line heights, UI states,
  responsive behavior, and light/dark appearance.
- Reuse existing semantic Tokens. Add a Token only if no semantically correct
  existing Token can preserve the current value.

## API, schema, dependency, or configuration changes

- No API, schema, dependency, permission, feature flag,
  generated client, business status, or font resource/loading change.
- Added Asset Library semantic style Tokens for selected filter foreground,
  selected hover surface, selected underline shadow, workspace footer shadow,
  breadcrumb radius, and light/dark breadcrumb link foreground.
- Lowered only the improved Legacy budgets in
  `web/scripts/style-audit-baseline.json`.

## Verification performed and remaining checks

- `npm run typecheck`: passed.
- `npm run lint`: passed, including Stylelint, Token checks, ownership tests,
  parser audit tests, and the lowered increase-only style audit.
- `npm test`: passed, 46 files and 195 tests.
- `npm run build`: passed; existing large chunk warnings remain.
- ESLint could not be run because the package has no ESLint executable,
  dependency, configuration, or script.
- Desktop browser verification at `http://127.0.0.1:4176` passed for both
  workspaces in light/dark themes. Loading, empty, selected filter,
  disabled/read-only permission, hidden collection-management action, and
  collection-not-visible states were exercised. The existing error component
  and error branches were inspected but no live network failure was forced.
- Breadcrumb hover/focus rules and Button selected/disabled rules were
  inspected; selected and disabled computed states were verified live.
- Mobile/responsive browser verification was intentionally skipped per the
  user's latest instruction. Existing responsive declarations were preserved.
- `git diff --check`: passed.
- Metrics: Legacy CSS 8,162 -> 7,888 (-274); `!important` 32 -> 32 (0);
  hard-coded CSS colors 338 -> 334 (-4); concrete `font-family` 12 -> 12 (0).
  Legacy radius debt 191 -> 190 and shadow debt 49 -> 47; business debt did
  not increase.
- Font resources remain unchanged: zero `@font-face` and zero font resource
  URLs before and after. No desktop visual difference was observed.

## Outstanding tasks

- None for this task.

## Known issues and risks

- Asset Library-looking selectors owned by nested shared Asset/Collection
  components remain Legacy and cannot be deleted in this page migration.
- The existing `AssetBrowser` emits a React `flushSync`-inside-lifecycle
  development warning on both workspace routes. It predates and is unrelated
  to this style migration.
- Existing Electron CSP and React Router future-flag warnings remain.
- Production build still reports existing large chunk warnings.
- Mobile layout was not visually checked at the user's request.

## Exact recommended next step

Review the scoped diff and commit it. Any migration of nested Asset Browser,
Collection Folder Browser, tree dialog, quick-detail, Asset Viewer, detail,
Artifacts, or Recycle Bin styles must be a separate task.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
