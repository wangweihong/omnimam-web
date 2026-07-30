# Project Handoff

## Current goal and status

Migrate the complete Task Center page family from global Legacy CSS ownership
to scoped CSS Modules without changing released product semantics, API
contracts, typography metrics, or font resources. Unrelated modules remain out
of scope.

Status: complete. Implementation, automated verification, and requested
desktop browser verification are complete. Mobile verification was excluded by
the user's latest instruction.

## Work completed in this session

- Read the repository SSOT workflow, Web rules, OmniMAM design-system skill,
  matching pinned SSOT (`spec-v1.8.1`, commit `d941878d9d32c023e4e1b6fa06693a57bf48afc3`),
  Global/Context Map, Task Center context, and complete released Task Center S1.
- Read `TaskCenter.tsx`, `TaskScheduleDetail`, their tests, all relevant Legacy
  selectors, and every TSX call site before deciding ownership.
- Added a page Module for Task Center and a component Module for the dedicated
  schedule detail; shared DAG workbench internals remain outside this migration.
- Replaced Task Center-owned global class names and updated tests to use stable
  roles, slots, and visible content instead of removed Legacy classes.
- Deleted 624 Legacy lines and changed one remaining shared focus declaration
  to a Token, for a net Legacy reduction of 623 lines.
- Replaced three concrete monospace fallback stacks with `var(--font-code)`.
- Removed the migrated schedule `!important` and lowered only improved style
  audit budgets.
- Corrected the existing Tailwind `.table-row` collision by making Task Center
  Module data rows own their grid layout instead of consuming the colliding
  global utility class.

## Current in-progress work

- None for this migration.

Last successful action: final typecheck, lint/style governance, all tests,
production build, diff checks, metrics, and desktop browser checks passed.

## Files added, modified, renamed, or removed

- Added: `web/src/pages/TaskCenter.module.css`.
- Added: `web/src/components/ui/task-schedule-detail.module.css`.
- Modified: `web/src/pages/TaskCenter.tsx`.
- Modified: `web/src/components/ui/task-schedule-detail.tsx`.
- Modified: `web/src/pages/TaskCenter.test.tsx`.
- Modified: `web/src/App.tsx`.
- Modified: `web/src/styles/legacy/components.css`.
- Modified: `web/src/styles/tokens.css`.
- Modified: `web/scripts/style-audit-baseline.json`.
- Modified: `docs/HANDOFF.md`.
- No file was renamed or removed. Generated `tsconfig.tsbuildinfo` churn was
  removed after verification.

## Key architectural or design decisions

- Treat the four Task Center list routes, generic resource details, schedule
  details, edit dialog, and route error boundary as one Task Center page family.
- Give page-owned rules to `TaskCenter.module.css` under `@layer pages` and the
  dedicated schedule component rules to its colocated Module under
  `@layer components`.
- Keep generic `task-detail-*`, `task-actions`, table/state/form primitives, and
  DAG workbench rules in Legacy because unrelated pages still call them.
- Preserve all existing font sizes, weights, and line heights. Use semantic
  font roles only.
- Add four narrowly scoped Tokens to preserve exact zero-radius, no-shadow,
  selected-row shadow, and focus-outline values without moving hardcoded debt
  into business CSS.

## API, schema, dependency, or configuration changes

- No API, schema, generated client, dependency, permission, feature flag,
  business state, or i18n contract change.
- Added CSS Tokens: `--radius-none`, `--shadow-none`,
  `--shadow-task-schedule-history-selected`, and
  `--table-row-focus-outline-color`.
- No theme source color changed; the shared table-row focus selector consumes
  the new Token with the same computed value.
- No font resource, `@font-face`, preload, URL, or font loading change.

## Verification performed and remaining checks

- `npm run typecheck`: passed.
- `npm run lint`: passed, including Stylelint, Token checks, ownership tests,
  parser audit tests, and the lowered increase-only style audit.
- ESLint is unavailable: the package has no ESLint executable, dependency,
  configuration, or script.
- `npm test`: passed, 46 files and 195 tests.
- `npm run build`: passed; existing large chunk warnings remain.
- `git diff --check`: passed.
- Desktop browser checks passed for light/dark Atomic Task lists, Task Group,
  DAG Group, Schedule lists, schedule detail, loading, empty, blocking error,
  selected, focus-visible, and disabled states.
- Desktop rows computed as `display: grid`; selected schedule history computed
  with the expected background/inset shadow and focus-visible outline.
- Live DAG detail follow-up inspection was blocked by the in-app browser URL
  policy; existing DAG workbench automated tests passed in the full suite.
- Mobile layout was not included in final verification per user instruction.
- Metrics: Legacy CSS `7888 -> 7265` (-623); `!important 32 -> 31` (-1);
  hardcoded hex colors `259 -> 259` (0); color functions `75 -> 75` (0);
  concrete/hardcoded `font-family 12 -> 9` (-3).
- Font resources remain unchanged at zero `@font-face` and zero font URLs.

## Deleted Legacy selectors

- Task Center page/list: `.task-center-page*`, `.task-resource-table*`,
  `.task-source-link`, `.task-run-row*`, and `.task-detail-actions`.
- Schedule edit/detail: `.task-schedule-edit-*` and all migrated
  `.task-schedule-*` identity, summary, panel, info, cron, JSON, state,
  instance, history, selected, and responsive selectors.
- Resource detail: `.task-structure-warning*`, `.task-related-table*`,
  `.task-output-*`, `.task-representation-*`, and `.task-dag-detail-page`.
- Shared generic selectors with external callers were intentionally retained.

## Outstanding tasks

- None for the requested style migration.
- A separate permission task should decide whether direct Task Center routes
  must show a dedicated permission-denied state before calling list APIs.

## Known issues and risks

- Pre-existing permission gap: with no Task Center permissions, navigation is
  hidden, but direct Atomic/Group list URLs still render cancel/retry actions
  because the list branch does not check `canOperateAtomic` or
  `canOperateGroups`. Backend authorization remains authoritative. This was
  observed and intentionally not changed in the style-only migration.
- The row layout now visually differs from the pre-migration broken state:
  Task Center data rows are correctly aligned to their grid headers instead of
  being overridden by Tailwind's `.table-row` display utility. Typography and
  all business behavior remain unchanged.
- Production build still reports existing large chunk warnings.

## Exact recommended next step

Review and commit the scoped migration. Handle the direct-route permission gap
as a separate behavior task with Task Center S1/S2 permission verification.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
