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
12. Fixed Asset Library enum localization for media type, asset/version source, representation type, and artifact producer type using exact contract-value mappings.
13. Replaced the remaining English `Collection` product copy in the Chinese catalog with the agreed term “素材集合”.
14. Localized Task Artifacts processing/registration filters, asset list/detail/version labels, canonical asset type options, application-run artifact media types, and task-output representation types.
15. Localized base status filters in Task Center, Application Platform, and workflow forms, including task statuses, visibility, engine health, capability availability/source, and application version status. Expanded shared labels for workflow, schedule, AI chat, upload, and execution states.
16. Unified remaining fixed frontend terminology in Chinese views: Artifact → 制品, Representation → 表现形式, Profile → 配置档案. Dynamic IDs, profile values, and API field names remain unchanged.

## Files added, modified, or removed

- Added: `web/src/i18n/**`, `web/src/components/ui/language-menu.tsx`, language/i18n tests, `web/scripts/check-i18n.mjs`, and `web/e2e/i18n.spec.ts`.
- Modified in the latest enum/status fix: `web/src/i18n/index.ts`, both locale copies of `common.json` and `asset-library.json`, Asset Library/Application Platform/Application Workflows/Task Center pages, shared asset/artifact tables, their tests, and this handoff.
- Earlier rollout files remain recorded in commit `37c8521 feat(web): add bilingual frontend i18n`.
- Removed: temporary `web/scripts/migrate-visible-i18n.mjs`.
- `web/tsconfig.tsbuildinfo` was refreshed by the verification commands and is the only generated metadata change in the worktree.

## Key architectural and design decisions

- Catalogs are frontend-owned and domain-scoped. The global switch is shown only after all current frontend modules were migrated.
- Non-English browser languages fall back to Chinese. Only an English first-choice browser language selects English in system mode.
- API errors resolve current locale, then Chinese, then English, then `detail`, `message`, and `code`.
- Contract values remain the source of status colors and behavior; only their display labels are localized. Unknown values are displayed unchanged.
- Asset enum helpers use exact namespaced lookups. No substring matching or dynamic-text translation is used; unknown or future enum values remain visible as raw values.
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
- `npm run test -- --run`: passed, 7 files and 15 tests.
- `npm run build`: passed. Existing bundle warning remains (`1,434.36 kB` main JS before gzip).
- `git diff --check`: passed.
- In-app browser: verified Chinese/English switching, English refresh persistence, visible theme/language controls, `html lang`, and no horizontal overflow at 1280px on Dashboard plus 10 additional list/detail routes.
- A stopped Playwright run completed the four desktop/mobile route-matrix cases for both locales successfully. The two persistence cases exposed a test setup issue that rewrote Chinese on every reload; the setup was corrected without rerunning E2E. Per user direction, no further E2E execution is required.
- No E2E or Chromium execution was performed for the latest enum/status fix.

## Remaining work

1. Review any remaining backend-provided dynamic enum-like text in a deployed environment; unknown values intentionally fall back to their original text.
2. Perform a product copy review of the English catalog. Automated checks pass, but the initial migration touched a large volume of copy.

## Known issues and technical debt

- Backend-provided unknown dynamic text and historical task names may remain English or unchanged by design.
- Task Center AtomicTask resources do not expose application/canvas origin fields in the current generated type, so only clearly SYSTEM schedules and ApplicationRun summaries receive system-name localization.
- The production bundle still exceeds Vite's 500 kB chunk warning threshold; this predates and is independent of i18n behavior.
- The corrected persistence E2E case has not been rerun because the user explicitly said E2E execution is unnecessary.

## Recommended next task

Verify Asset Library and Task Center against deployed backend data for backend-only dynamic text, then conduct a focused English copy review. Do not rerun E2E unless explicitly requested.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
