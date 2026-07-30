# Project Handoff

## Current goal and status

Migrate only the styles owned by `web/src/components/ui/asset-editor-workspace.tsx`
from global Legacy CSS to a colocated CSS Module while preserving released Asset
Library semantics, behavior, typography metrics, font resources, themes, and
unrelated modules.

Status: complete. Implementation, automated verification, metrics, and desktop
light/dark browser verification are complete. Mobile and narrow-screen testing were
explicitly excluded by the user.

## Work completed in this session

- Read the repository SSOT workflow, complete Web rules, OmniMAM design-system
  skill, matching pinned SSOT (`spec-v1.8.1`, commit
  `d941878d9d32c023e4e1b6fa06693a57bf48afc3`), Global/Context Map, Asset Library
  context, and relevant released S1 rules.
- Confirmed that content edits create a new immutable `AssetVersion`; kept save,
  reset, undo, redo, and all backend editing actions disabled as before.
- Read the component, its tests, its sole production caller in `AssetViewer`, all
  related Legacy selectors, and every shared selector caller before deciding style
  ownership.
- Added `asset-editor-workspace.module.css`, replaced all 18 component-owned
  `asset-editor-*` class names, used `aria-pressed` for selected state, and used
  `data-toolrail-layout` plus a local class for floating toolrail layout.
- Added three exact-value Asset Editor color Tokens and explicitly consumed
  `var(--font-ui)` without changing font size, weight, or line height.
- Deleted the superseded Legacy base and responsive rules. Kept the shared
  `asset-disabled-action` Legacy rule because three other components call it.
- Added style-ownership regression coverage and lowered only the improved Legacy
  line and hardcoded-color budgets.
- Removed generated `tsconfig.tsbuildinfo` verification churn.

## Current in-progress work

- None.

Last successful action: desktop browser verification completed and the original
light theme was restored.

## Files added, modified, renamed, or removed

- Added: `web/src/components/ui/asset-editor-workspace.module.css`.
- Modified: `web/src/components/ui/asset-editor-workspace.tsx`.
- Modified: `web/src/components/ui/asset-editor-workspace.test.tsx`.
- Modified: `web/src/styles/legacy/components.css`.
- Modified: `web/src/styles/tokens.css`.
- Modified: `web/tests/style-ownership.test.ts`.
- Modified: `web/scripts/style-audit-baseline.json`.
- Modified: `docs/HANDOFF.md`.
- No file was renamed or removed.

## Key architectural or design decisions

- The migration unit is `AssetEditorWorkspace`, not the full Asset Library page,
  `AssetViewer`, Markdown workspace, media viewer, or Canvas editor.
- `asset-disabled-action` remains shared global styling; all `asset-editor-*`
  selectors were component-owned and were migrated.
- The editor surface intentionally stays dark in both themes. The new Token values
  exactly match the deleted Legacy literals, so no visual change was introduced.
- Existing responsive rules were migrated source-for-source, but their runtime
  behavior was not tested by explicit user instruction.

## API, schema, dependency, or configuration changes

- No API, schema, dependency, permission, business-state, or runtime configuration
  changes.
- Added CSS Tokens: `--asset-editor-workspace-background`,
  `--asset-editor-panel-background`, and `--asset-editor-canvas-highlight`.
- No font file, `@font-face`, font URL, preload, or loading strategy change.

## Verification performed and remaining checks

- Passed `npm run typecheck`.
- ESLint was not runnable: the repository has no ESLint dependency, configuration,
  or script. No dependency was introduced for this migration.
- Passed `npm run stylelint`.
- Passed `npm run style:governance` including 11 ownership/audit tests.
- Passed `npm run style:audit` against the tightened baseline.
- Passed component tests: 4/4.
- Passed full tests: 46 files, 196/196 tests.
- Passed `npm run build`; only the existing large-chunk warning remains.
- Desktop browser: verified light/dark themes, selected, focus-visible, disabled,
  empty preview, fixed dimensions, and no component overflow. Hover rules were
  inspected in the local Module. Loading/error/permission-denied branches remain
  caller-owned and unchanged; the read-only/disabled permission presentation was
  visible in `AssetViewer`.
- Browser console showed an existing `AssetBrowser` `flushSync` lifecycle warning;
  it is outside this component and was not changed.
- Excluded: mobile and narrow-screen testing, per user instruction.

## Migration metrics

- Deleted Legacy selectors: 18 (`asset-editor-workspace`, `topbar`,
  `primary-actions`, `history-actions`, `topbar-button`, `meta`, `toolrail`,
  `workspace-floating-tools`, `tool-category`, `canvas`, `image`, `video`,
  `document`, `audio`, `media-empty`, `unavailable-note`, `subtools`, and
  `subtool-button`, all with the `asset-editor-` prefix).
- `components.css`: 6499 to 6300 lines; total Legacy CSS: 7198 to 6999 lines
  (`-199`).
- `!important`: 31 to 31 (`0`).
- Hardcoded hex colors: total 259 to 253 (`-6`); Legacy 176 to 167 (`-9`);
  Tokens 71 to 74 (`+3`, the exact-value semantic replacements).
- Hardcoded font-family declarations: 9 to 9 globally; this component remained
  0 concrete font families and now explicitly uses `var(--font-ui)`.
- Font-size declarations: 323 to 323; line-height declarations: 41 to 41.
- Visual difference: none intended or observed on desktop.
- Font resources: unchanged (`@font-face` 0 to 0; font resource URLs 0 to 0).

## Outstanding tasks

- None for this migration.

## Known issues and risks

- Mobile and narrow-screen behavior retains source-equivalent CSS but was not
  runtime-tested by user instruction.
- ESLint remains unavailable in the repository toolchain.
- Existing build chunk-size and `AssetBrowser` `flushSync` warnings remain outside
  this migration's scope.

## Exact recommended next step

Review the scoped diff and, if accepted, commit this single-component migration.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
