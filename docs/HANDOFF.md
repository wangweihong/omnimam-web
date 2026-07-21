# Project Handoff

## Current project goal

Complete a frontend-only `zh-CN` / `en-US` rollout across the registered Web routes, including shared language state, localized formatting/errors/statuses, and conservative localization of known system-generated task names. Do not change SSOT, backend contracts, permissions, business statuses, or generated clients.

## Completed in this session

1. Added `i18next`, `react-i18next`, and `i18next-browser-languagedetector`, with initialization completed before React rendering.
2. Added catalogs for `common`, `application-platform`, `task-center`, `asset-library`, `ai-chat`, `canvas`, and `model-management` in `zh-CN` and `en-US`.
3. Added `system | zh-CN | en-US` language preference using localStorage key `omnimam-ui-language`, browser-language fallback, system `languagechange` handling, and `<html lang>` synchronization.
4. Added a Globe language menu beside the theme menu. Fixed the collapsed sidebar so both controls remain visible; expanded desktop and mobile keep them side by side.
5. Migrated the application shell, shared UI, Dashboard, Asset Library, AI Chat, Canvas, Model Management, Application Platform, Provider Capabilities, Workflows, and Task Center visible copy to catalogs.
6. Added locale-aware `formatDateTime`, `formatNumber`, `getLocalizedErrorMessage`, `getStatusLabel`, and `getTaskDisplayName` helpers. Removed fixed `zh-CN` date formatting and forced-Chinese API error selection from production source.
7. Converted module-level labels and user-input Zod validation messages to runtime translation keys/schema factories so language changes take effect without a refresh.
8. Added exact system-task mappings for the seven released identifiers. SYSTEM schedules use `system_key`/`reconcile_ref`; ApplicationRun task summaries use `function_ref`. User-authored and insufficiently typed Task Center names remain unchanged.
9. Added `npm run check:i18n` for catalog/key/interpolation/non-empty parity, English catalog contamination, and production hard-coded Chinese scanning. Removed the one-time migration script.
10. Added unit coverage for browser locale resolution, all language preferences, system-language changes, HTML language, language menu, status/error fallback, and system task names. Updated existing localized status assertions.
11. Added desktop/mobile bilingual Playwright cases for registered list routes, overflow, and preference persistence.

## Files added, modified, or removed

- Added: `web/src/i18n/**`, `web/src/components/ui/language-menu.tsx`, language/i18n tests, `web/scripts/check-i18n.mjs`, and `web/e2e/i18n.spec.ts`.
- Modified: `web/package.json`, `web/package-lock.json`, `web/src/main.tsx`, `web/src/App.tsx`, shared status/error/toast/list/dialog/form/table components, all major page modules, `web/src/shared/api/platform.ts`, `web/src/shared/realtime/realtime-provider.tsx`, `docs/frontend-system-design.md`, and this handoff.
- Removed: temporary `web/scripts/migrate-visible-i18n.mjs`.
- Preserved: existing `web/tsconfig.tsbuildinfo` worktree state; typecheck/build refreshed its contents.

## Key architectural and design decisions

- Catalogs are frontend-owned and domain-scoped. The global switch is shown only after all current frontend modules were migrated.
- Non-English browser languages fall back to Chinese. Only an English first-choice browser language selects English in system mode.
- API errors resolve current locale, then Chinese, then English, then `detail`, `message`, and `code`.
- Contract values remain the source of status colors and behavior; only their display labels are localized. Unknown values are displayed unchanged.
- System task names use exact stable identifiers and require an explicit system context. English names are never translated by substring, regex, or heuristic.
- User text, resource names, files, prompts, logs, JSON, identifiers, and unknown backend dynamic text remain unchanged.
- No SSOT, API, generated client, permission, feature flag, business status, or server-side preference change was made.

## API, schema, and configuration changes

- New frontend dependencies: `i18next`, `react-i18next`, `i18next-browser-languagedetector`.
- New npm script: `check:i18n`.
- New local browser setting: `omnimam-ui-language` with values `system`, `zh-CN`, or `en-US`.
- No backend API/schema/configuration changes and no generated-client changes.

## Verification results

- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run typecheck`: passed.
- `npm run test -- --reporter=dot`: passed, 7 files and 14 tests.
- `npm run build`: passed. Existing bundle warning remains (`1,430.94 kB` main JS before gzip).
- `git diff --check`: passed.
- In-app browser: verified Chinese/English switching, English refresh persistence, visible theme/language controls, `html lang`, and no horizontal overflow at 1280px on Dashboard plus 10 additional list/detail routes.
- A stopped Playwright run completed the four desktop/mobile route-matrix cases for both locales successfully. The two persistence cases exposed a test setup issue that rewrote Chinese on every reload; the setup was corrected without rerunning E2E. Per user direction, no further E2E execution is required.

## Remaining work

1. Perform a product copy review of the English catalog. Automated contamination checks pass, but this migration touched a large volume of machine-generated catalog copy.
2. Measure unknown backend dynamic text and historical task-name fallbacks in a deployed environment before considering an SSOT/backend localization extension.

## Known issues and technical debt

- Backend-provided unknown dynamic text and historical task names may remain English or unchanged by design.
- Task Center AtomicTask resources do not expose application/canvas origin fields in the current generated type, so only clearly SYSTEM schedules and ApplicationRun summaries receive system-name localization.
- The production bundle still exceeds Vite's 500 kB chunk warning threshold; this predates and is independent of i18n behavior.
- The corrected persistence E2E case has not been rerun because the user explicitly said E2E execution is unnecessary.

## Recommended next task

Conduct a focused English copy review. Do not rerun E2E unless explicitly requested, and do not repeat the completed infrastructure or source migration.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
