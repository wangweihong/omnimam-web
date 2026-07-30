# Project Handoff

## Current goal and status

Migrate only the styles directly owned by `web/src/pages/ApplicationPlatform.tsx`
from global Legacy CSS to its page CSS Module without changing released product
semantics, API contracts, typography metrics, font resources, or unrelated
Application Platform pages/components.

Status: complete. Implementation, automated verification, metrics, and the
available desktop browser inspection are complete. Mobile verification was
excluded by the user.

## Work completed in this session

- Read the repository SSOT workflow, complete Web rules, OmniMAM design-system
  skill, matching pinned SSOT (`spec-v1.8.1`, commit
  `d941878d9d32c023e4e1b6fa06693a57bf48afc3`), Global/Context Map,
  Application Platform context, and relevant released S1 sections.
- Read `ApplicationPlatform.tsx`, its existing Module, every related Legacy
  selector, and all repository call sites before deciding ownership.
- Kept shared `application-platform-page/shell/table`,
  `provider-capability-*`, `task-*`, `table-*`, and button primitives in Legacy
  because callers remain outside this page file.
- Added page-owned Module rules for template/binding tables, object-info UI,
  engine-detail modifiers, the capability preview dialog, template parameter
  configuration, the application detail panel, and readonly summaries.
- Replaced all direct calls to the migrated selectors and deleted their Legacy
  rules, including responsive rules and grouped-selector entries.
- Replaced the object-info concrete monospace stack with `var(--font-code)`
  while preserving its 12px size, inherited weight, and 1.6 line height.
- Added `--form-required-indicator`; the existing Canvas token now aliases it
  with the same source value. Removed the page's fixed-color inline style.
- Corrected the existing Tailwind `.table/.table-row` collision by giving the
  migrated template and binding tables full Module layout ownership.
- Lowered only improved increase-only style audit budgets.

## Current in-progress work

- None.

Last successful action: final diff, metrics, typecheck, lint/style governance,
all tests, and production build passed.

## Files added, modified, renamed, or removed

- Modified: `web/src/pages/ApplicationPlatform.tsx`.
- Modified: `web/src/pages/Applications.module.css`.
- Modified: `web/src/styles/legacy/components.css`.
- Modified: `web/src/styles/theme.css`.
- Modified: `web/scripts/style-audit-baseline.json`.
- Modified: `docs/HANDOFF.md`.
- No file was added, renamed, or removed. Generated `tsconfig.tsbuildinfo` churn
  was removed after verification.

## Key architectural or design decisions

- Treat only styles called directly by `ApplicationPlatform.tsx` and having no
  external caller as page ownership candidates.
- Preserve imported child-component and cross-page shared styling in Legacy for
  later, separately scoped migrations.
- Use existing semantic color, surface, radius, spacing, and font Tokens in the
  page Module; add only the missing generic required-indicator color role.
- Preserve responsive breakpoints and declarations, but do not run mobile
  viewport tests per the user's instruction.

## API, schema, dependency, or configuration changes

- No API, schema, generated client, dependency, permission, business state,
  feature flag, or i18n contract change.
- Added CSS Token `--form-required-indicator`; existing
  `--canvas-required-indicator` now aliases it with the same `#ff3838` value.
- No font resource, `@font-face`, preload, URL, or loading-strategy change.

## Verification performed and remaining checks

- `npm run typecheck`: passed.
- `npm run lint`: passed, including Stylelint, Token checks, ownership tests,
  parser audit tests, and style audit.
- ESLint is unavailable: no executable, dependency, configuration, or script is
  present in the package.
- `npm test`: passed, 46 files and 195 tests.
- `npm run build`: passed; existing large-chunk warnings remain.
- `git diff --check`: passed.
- Desktop light-theme browser inspection covered loading, normal application
  and template data, disabled pagination, computed grid layout, and typography.
- The first template screenshot exposed the pre-existing Tailwind row collision;
  it was corrected in the final implementation.
- Post-fix live browser follow-up and live dark-theme verification were blocked
  by the in-app browser localhost URL policy. Static theme/state inspection and
  semantic Token governance passed; no alternate browser workaround was used.
- Loading, empty, blocking error, permission-gated, hover, focus-visible,
  disabled, and non-applicable selected branches were inspected in code. The
  migrated UI introduces no new product state.
- Responsive rules were statically preserved; mobile layout testing was
  explicitly excluded by the user.
- Metrics: Legacy CSS `7265 -> 7198` (-67); `!important 31 -> 31` (0);
  hex colors `259 -> 259` (0); color functions `75 -> 75` (0);
  hardcoded `font-family 9 -> 9` (0); concrete object-info font stack
  occurrences `1 -> 0` (-1); inline styles `23 -> 22` (-1).
- Font resources remain unchanged at zero `@font-face` and zero font URLs.

## Deleted Legacy selectors

- `.application-platform-template-row` and its grouped cell/text rules.
- `.engine-binding-row` and its grouped cell/text rules.
- `.object-info-dialog`, `.object-info-meta`, `.object-info-raw`.
- `.engine-detail-sidebar`, `.engine-capability-detail-main`,
  `.engine-capability-switcher` and its responsive rule.
- `.provider-capability-preview-dialog` and its responsive grouped entry.
- `.template-parameter-configuration`, its child rules, and its responsive rule.
- `.application-detail-panel`.
- `.application-readonly-card` from its grouped Legacy rule.

## Outstanding tasks

- None for this page migration.

## Known issues and risks

- Template and binding rows visually differ from the pre-migration broken
  state: they now align with their grid headers instead of being overridden by
  Tailwind display utilities. Typography and business behavior are unchanged.
- Live dark-theme and post-fix desktop browser verification could not be
  completed because of the browser URL policy; automated and static checks pass.
- Production build still reports existing large-chunk warnings.

## Exact recommended next step

Review and commit this scoped Application Platform page migration. Choose the
next page or independently owned UI component as a separate migration task.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
