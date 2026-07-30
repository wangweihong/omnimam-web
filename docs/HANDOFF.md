# Project Handoff

## Current goal and status

Create the parser-backed OmniMAM Web style audit CLI with terminal and JSON
reports, increase-only debt enforcement, and package-script integration.

Status: complete. The audit CLI, tests, baseline, package integration,
documentation, and full project verification are complete.

## Work completed in this session

- Read all mandatory workflow and implementation rules and classified this as
  behavior-preserving style infrastructure with no business-domain contract.
- Confirmed the pinned SSOT commit matches `SSOT_VERSION` at
  `d941878d9d32c023e4e1b6fa06693a57bf48afc3` (`spec-v1.8.1`).
- Inspected the existing Stylelint setup, style ownership tests, package
  scripts, style documentation, and current dirty worktree.
- Preserved the completed Step 20 Stylelint work as the foundation for this
  task; no unrelated existing change will be reverted.
- Added a PostCSS/value/selector parser audit and TypeScript-AST inline-style
  scanner with terminal and JSON output.
- Added six ownership categories, font resource reporting, informational
  typography metrics, and a committed increase-only debt baseline.
- Added focused parser tests and retained all pre-existing governance checks in
  the aggregate lint gate.

## Current in-progress work

None for this task.

Last successful action: the complete validation matrix and final metric/diff
reconciliation passed.

## Files added, modified, renamed, or removed

- Added: `web/scripts/style-audit.mjs`,
  `web/scripts/style-audit-baseline.json`, `web/tests/style-audit.test.ts`.
- Modified: `web/package.json`, `web/package-lock.json`,
  `web/src/styles/README.md`, `docs/style-system-audit.md`,
  `docs/HANDOFF.md`.
- No CSS rule file, runtime source, font resource, API, or generated client was
  changed by this task. No file was renamed or removed.
- Preserve unrelated pre-existing dirty-worktree changes in SSOT, AI Chat,
  Canvas, Providers, Applications, earlier style governance, Docker, and
  generated build info.

## Key architectural or design decisions

- Use PostCSS plus dedicated selector/value parsers so comments, selector IDs,
  and URL fragments do not create obvious metric false positives.
- Use the TypeScript AST for explicit JSX/TSX `style` attributes; inline style
  remains informational and is not rejected by the audit.
- Classify CSS into `legacy`, `vendor`, `fonts`, `tokens`, `base`, and
  `business`; non-Module `[data-slot]` selectors are the global-slot metric.
- Guard existing Legacy and business debt per ownership category. Global
  `!important` and `[data-slot]` totals are also guarded; Token/vendor/font
  ownership and informational metrics are reported without automatic failure.
- Treat declarations mixing a semantic radius/shadow Token with a literal as
  hard-coded debt. A declaration is semantic only when all visual values are
  the expected Token role.
- Preserve previous Stylelint/Token/ownership checks under `style:governance`;
  `lint` runs those checks and the new increase-only audit.

## API, schema, dependency, or configuration changes

- No API, schema, permission, state, data structure, business flow, visible
  copy, runtime dependency, or font resource/loading change.
- Direct development dependencies added for the audit:
  `postcss@8.5.25`, `postcss-selector-parser@7.1.4`, and
  `postcss-value-parser@4.2.0`.
- Added `style:governance`, changed `style:audit` to the terminal increase
  gate, and added `style:audit:json`; aggregate `lint` still runs every style
  governance check.

## Verification performed and remaining checks

- `npm run typecheck`: passed.
- `npm run lint`: passed, including Stylelint, configuration negative tests,
  base/font/semantic Token checks, 8 ownership tests, 2 parser audit tests, and
  the increase-only audit.
- `npm test`: passed, 46 files and 195 tests.
- `npm run build`: passed; existing large chunk warnings remain.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run style:audit`: passed against the committed baseline.
- `npm run --silent style:audit:json`: emitted valid JSON.
- `git diff --check`: passed after the final documentation refresh.
- ESLint was not run because the Web package has no ESLint dependency, config,
  or script.
- Final status and metric reconciliation completed.

## Metrics

- Legacy CSS: 8,162 → 8,162 lines (0); no Legacy rule deleted.
- CSS `!important`: 32 → 32 (0).
- Parser-backed hard-coded CSS colors: 338 → 338 (0), comprising 262 hex and
  76 rgb/rgba/hsl/hsla occurrences.
- Hard-coded border radius: 215 → 215 (0); box shadow: 70 → 70 (0).
- Deep selectors: 104 → 104 (0); global `[data-slot]`: 8 → 8 (0).
- Concrete/non-role `font-family`: 12 → 12 (0).
- Business CSS concrete names: Inter 0, Noto Sans SC 0, Arial/Helvetica/
  PingFang SC/Microsoft YaHei 0; non-semantic business `font-family` 0.
- `@font-face`: 0; font resource URLs: 0. No font resource governance was
  performed.
- CSS inventory: 28 files and 13,029 lines. Informational-only counts: 23
  inline style attributes, 319 `font-size`, and 40 `line-height` declarations.
- Visual change: none; tooling and documentation do not alter emitted CSS.

## Outstanding tasks

None for this task.

## Known issues and risks

- Six npm audit findings remain in the existing dependency graph (4 moderate,
  2 high); no automatic dependency upgrade was attempted in this scoped task.
- Existing large production chunks still trigger Vite warnings.
- Inline Stylelint baselines mark existing selector debt in layout, Providers,
  and AssetCard; remove each only with its owning component/domain migration.

## Exact recommended next step

Create a separate scoped migration for one shared component or one business
domain, remove its replaced Legacy rules after searching all references, then
lower only the affected values in `web/scripts/style-audit-baseline.json`.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
