# Handoff

## Current Goal And Status

- Goal: replace the approved Notification Center prototype's local records with the released Notification REST API and user SSE contracts while preserving the approved demo-derived UI and light/dark themes.
- Status: complete. The approved Notification Center UI now consumes the released REST and unified user SSE contracts from `spec-v1.8.0`; automated and desktop browser verification passed.

## Completed This Session

- Read `skills/ssot-product-workflow/SKILL.md`, `web/AGENTS.md`, and the OmniMAM design-system skill.
- Confirmed `ssot` is pinned at `d941878d9d32c023e4e1b6fa06693a57bf48afc3`, matching `SSOT_VERSION` (`spec-v1.8.1`).
- Read `ssot/GLOBAL_CONTEXT.md` and `ssot/CONTEXT_MAP.md`; the primary domain is `notification-center`.
- Confirmed `spec-v1.8.0` is the released formal implementation basis; `spec-v1.8.1` adds context navigation only.
- Read the Notification Center Domain Context, relevant S1 inbox/frontend/lifecycle/phase-one sections, and S2 OpenAPI, permissions, and errors.
- Reproduced the demo's notification bell, fixed right drawer, filter tabs, summary region, grouped cards, fixed footer, and full page structure in shared React components.
- Added permission-gated shell entry and `/notifications` route.
- Added a dedicated bilingual Notification Center i18n namespace.
- Added focused interaction coverage for drawer filtering/read-all and page archive/unarchive behavior.
- Added Notification Center semantic visual tokens without increasing the business-style audit baseline.
- Added released notification permissions to the existing Vite development `/api/v1/me` mock so the permission-gated prototype is reviewable.
- Verified the drawer and full page in the browser at desktop and `390x844` mobile sizes.
- Remapped the Notification Center's foreground, surface, border, selected, status, overlay, scrollbar, and shadow tokens to theme-aware project `--ui-*` sources.
- Added a dedicated theme-aware notification badge foreground token and consumed it in the notification CSS Module.
- Restored the previous Demo-derived dark Notification Center palette as the shared default, including surfaces, status colors, borders, overlay, selected states, and shadows.
- Isolated light-theme mappings under `.light` so dark colors no longer change when the light-theme support is enabled.
- Generated the formal Notification Center client from the released OpenAPI and registered it in `generate:clients`.
- Replaced local prototype records and state mutation with TanStack Query list/count queries, server-side filters, infinite page loading, and formal inbox mutations.
- Routed all released `notification.*` UserEvents through the existing global SSE provider to invalidate Notification Center REST facts.
- Regenerated the SSE client from the pinned release so Notification event types and payloads are available to the Web runtime.
- Added contract-shaped development REST mocks for list filtering/pagination, unread counts, batch/all read, read/unread, archive, and unarchive.
- Reworked focused tests to assert generated-client calls, query invalidation, server filtering, and the released Notification SSE envelope.

## In Progress

- None.

Last successful action: desktop browser verification completed in light and dark themes with the formal development REST flow; the review state was restored to six unread notifications in light theme.

## Files Changed

- Added: `docs/HANDOFF.md` (live task checkpoint).
- Added: `web/src/components/ui/notification-center.tsx`.
- Added: `web/src/components/ui/notification-center-data.tsx`.
- Added: `web/src/components/ui/notification-center.module.css`.
- Added: `web/src/components/ui/notification-center-page.module.css`.
- Added: `web/src/components/ui/notification-center.test.tsx`.
- Added: `web/src/i18n/locales/zh-CN/notification-center.json`.
- Added: `web/src/i18n/locales/en-US/notification-center.json`.
- Added: `web/scripts/generate-notification-center-client.mjs`.
- Added: `web/src/shared/api/generated/notification-center-client.ts`.
- Modified: `web/package.json`.
- Modified: `web/src/App.tsx`.
- Modified: `web/scripts/task-center-mock.ts`.
- Modified: `web/src/components/ui/button.tsx`.
- Modified: `web/src/components/ui/dialog.tsx`.
- Modified: `web/src/components/ui/index.ts`.
- Modified: `web/src/i18n/index.ts`.
- Modified: `web/src/i18n/types.ts`.
- Modified: `web/src/shared/api/generated/sse-client.ts`.
- Modified: `web/src/shared/query-keys.ts`.
- Modified: `web/src/shared/realtime/realtime-provider.tsx`.
- Modified: `web/src/shared/realtime/realtime-provider.test.ts`.
- Modified: `web/src/styles/tokens.css`.

## Decisions

- Treat the demo's notification-center page structure, region order, spacing hierarchy, card organization, drawer flow, and state presentation as fixed implementation requirements.
- Use existing Web UI components and design tokens; do not invent new product fields, API paths, permissions, errors, or business states.
- Keep the approved demo-derived UI structure while replacing its data source and state transitions with released contracts.
- Demo examples that conflict with the release gate were replaced by ACTIVE standalone AtomicTask and CanvasRun topics while preserving the demo's visual organization.
- Inbox state and attention state remain independent. Archive/unarchive follows S1/S2: unarchive restores `read` and never changes `attention_status`.
- Notification titles and summaries now come directly from the server DTO; only display labels for released enums remain in Web i18n.
- Drawer filters use server queries limited to 20 recent records. The full page uses 20-record server pages with automatic incremental loading.
- Notification `created/updated/deleted/unread_count_changed` UserEvents are refresh hints only; the Web invalidates Notification REST queries and never treats SSE payloads as complete Notification facts.
- Notification Preference endpoints are generated but no settings surface was added because `demo/notification-center.html` contains no preference UI contract.

## API, Schema, Dependency, And Configuration Changes

- No production API, schema, dependency, runtime configuration, error-code, permission-code, or business-state changes.
- Development mock only: `/api/v1/me` now returns the four released Notification Center inbox/preference permissions.
- UI foundation: `Button` adds a notification surface and `Dialog` adds a right-drawer variant, overlay class hook, horizontal header option, and missing Trigger/Close ref forwarding.
- Styling: added `notification-*`, `--radius-notification-*`, and `--shadow-notification-*` tokens for the fixed demo visual contract.
- The Notification Center token family now derives from the active project theme; no structure, spacing, interaction, API, or business-state contract changed.
- Dark theme uses the previous Demo-derived Notification Center values as the default; light theme is an explicit `.light` semantic override.
- Generated API surface: list, unread count, batch/all read, read, unread, archive, unarchive, get preferences, and put preferences, exactly as released in Notification Center OpenAPI.
- No new dependency was added.

## Verification

- Passed `npm run typecheck`.
- Passed `npm run check:i18n` for 8 namespaces and 2 locales.
- Passed focused Notification Center and realtime tests: 6/6.
- Passed full tests: 47 files, 199/199 tests.
- Passed `npm run lint`, including Stylelint, token checks, ownership tests, and style audit with no business baseline increase.
- Passed `npm run build`; the existing large-chunk warning remains.
- Desktop browser: verified the fixed `420x680` drawer at top/right `72/18`, filters, empty state, read-all counter update, full-page navigation, full-page two-column layout, and no horizontal overflow.
- Desktop theme follow-up: verified the drawer and full page at `1440x1000` in both light and dark themes, including card status colors, selected filters, borders, overlay, shadows, fixed footer, contrast, legibility, and zero horizontal overflow.
- Dark regression follow-up: verified computed dark values match the previous Demo contract (`#edf2ff`, `rgba(15, 20, 30, 0.98)`, `#79a7ff`, original alpha levels and shadows) for both page and drawer.
- Light regression follow-up: verified the `.light` override still resolves to the light card/popover surfaces and light foreground values with no horizontal overflow.
- Formal desktop browser flow: verified initial loading to six REST-backed notifications, server-side system empty filter, archive count changes, archived query, unarchive restoring `read` without changing attention, mark-unread restoration, and drawer loading six REST-backed records.
- Formal browser verification ended with six unread notifications, light theme, no horizontal overflow, and no browser console errors.
- Mobile browser (`390x844`): verified the `374x766` drawer at top/right `70/8`, fixed footer, card wrapping, no overlap or horizontal overflow, full-page single-column layout, and hidden left filter per the demo breakpoint.
- Mobile light/dark theme verification was not run for this follow-up, per explicit user instruction.
- Browser console had no application errors. Existing Electron CSP and React Router v7 future warnings remain unrelated.

## Outstanding Tasks

- User review of visual and interaction fidelity against `demo/notification-center.html`.
- Notification Preference UI remains a separate product surface because it is not represented in the fixed demo visual/interaction contract.

## Known Issues And Risks

- The worktree already contains unrelated changes: `web/tsconfig.tsbuildinfo` is modified and `demo/` is untracked. Preserve them.
- `docs/HANDOFF.md` was deleted before this session and is recreated because repository rules require a live checkpoint.
- The demo contains CONTRACT_GAP/FUTURE Asset, Application, Engine, ProviderModel, and system examples; these cannot be presented as current product capability.
- The Vite development server keeps contract-shaped demo notifications in process memory; production Web state comes from the generated REST client and Query cache.
- The existing mobile application shell occupies a tall top navigation area before page content; the Notification Center page itself follows the demo mobile breakpoint and does not overflow.
- Responsive light/dark theme behavior remains unverified in this follow-up because the user explicitly excluded mobile testing.
- The review server is running at `http://127.0.0.1:9991/`.

## Recommended Next Step

Review the formally integrated drawer and full page at `http://127.0.0.1:9991/notifications`; if accepted, the next separate milestone is the Notification Preference settings surface.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
