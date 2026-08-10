# Handoff

## Current Goal And Status

- Goal: retain the Demo V4 AppStudio layout and global theme, unify typography, and replace the hand-written source browser with an IDE-style file tree and code viewer.
- Status: typography and the `react-arborist`/CodeMirror source browser are implemented and pass targeted automated checks; authenticated desktop browser verification is complete.
- Latest fix: `make compose` now passes after replacing 16 AppStudio business CSS hardcoded radii with existing semantic radius tokens.
- SSOT: `spec-v1.21.0` at `5a654a1c1e14c1f454e17a5b4190af379f13bb5c`.

## Work Completed In This Session

- Confirmed the `spec-v1.21.0` annotated tag resolves to the current `ssot` submodule commit.
- Synchronized root `SSOT_VERSION` metadata to `spec-v1.21.0` with release date `2026-08-10`.
- Read the released AppStudio Preview contract and confirmed that `endpoint_summary.display_ref` is a permission-trimmed controlled reference, not a value that may be rewritten into a Host/Port URL.
- Locked the first migration phase to the create page, project list, and chat/Preview/source workbench. Runtime administration remains deferred.
- Migrated the create page to the Demo V4 centered prompt composition while retaining the real model selector, suggestions, pending state, Toast behavior, and success navigation.
- Migrated the project list to a compact DataTable with total and current-page status statistics using only `StudioApplication` fields.
- Migrated the detail workbench to desktop chat plus Preview/source and mobile chat/Preview/source views, including controlled real Preview iframe eligibility and explicit unavailable states.
- Added responsive Demo V4 layout styling while keeping all AppStudio colors on global semantic theme tokens.
- Added the Chinese and English strings required by the new toolbar, list statistics, workbench views, and Preview states.
- Updated `studio-domains.test.tsx` for the new create/list/workbench structure, controlled Preview iframe states, source view switch, and Preview refresh request.
- Passed `npm test -- src/components/ui/studio-domains.test.tsx` (16 tests), `npm test -- src/components/ui/appstudio-agent-stream.test.ts` (5 tests), `npm run typecheck -- --pretty false`, and `npx stylelint src/components/ui/studio-domains.module.css` from `web/`.
- Started the local dev server at `http://localhost:4173` and authenticated successfully with the provided local admin account.
- Recovered the authenticated in-app browser and inspected the desktop create page at `1280x720`.
- Removed the create-page helper sentence requested by the user from the rendered structure and both locale resources.
- Scoped shadcn semantic variables to the dark AppStudio canvas, fixing the model selector and local toolbar actions inheriting unreadable light-theme foreground/background values.
- Verified the model selector in the browser: foreground `rgb(184, 190, 185)`, background `rgb(24, 27, 25)`, and border `rgba(255, 255, 255, 0.14)`; the removed helper sentence is absent.
- Re-ran `studio-domains.test.tsx` (16 passed), target stylelint, and task-file `git diff --check` after the create-page corrections.
- Preserved the established Runtime diagnostics layout and fixed only AppStudio ghost-button colors through the existing `--button-ghost-*` tokens; no new palette or layout treatment was introduced.
- Verified on the authenticated detail route that Runtime refresh, local toolbar, Agent controls, and Preview refresh use transparent backgrounds with the existing dark-canvas foreground. Re-ran `studio-domains.test.tsx` (16 passed), target stylelint, and task-file `git diff --check`.
- Removed AppStudio-private dark color tokens, fixed hexadecimal/RGB colors, and the model menu's independent dark override from `studio-domains.module.css`; AppStudio now resolves colors from global semantic theme/component tokens.
- Re-ran `studio-domains.test.tsx` (16 passed), `appstudio-agent-stream.test.ts` (5 passed), typecheck, and target stylelint after the global-theme cleanup.
- Replaced the permanently expanded Build, Release, and Runtime Instance tables with permission-controlled buttons and Dialog-hosted lists; preserved loading, error, empty, endpoint, and Build cancellation behavior.
- Verified the lifecycle dialogs at desktop and mobile widths, including available-width sizing and absence of document-level horizontal overflow.
- Replaced the hand-written recursive source tree with a read-only `react-arborist` file browser supporting folder collapse, keyboard selection, disabled deleted files, and responsive virtualization height.
- Extended the existing read-only CodeMirror viewer with CSS, HTML, JavaScript, JSX, TypeScript, TSX, JSON, Markdown, and plain-text modes while preserving source API and revision behavior.
- Passed `studio-domains.test.tsx` (16 tests), `appstudio-agent-stream.test.ts` (5 tests), TypeScript, target Stylelint, and `git diff --check` after the source-browser integration.
- Ran `make compose` successfully: Docker image build, full frontend lint/style governance, style audit (business radius back to baseline 24), production build, list-table contract check, and frontend container startup all passed.

## Current In-Progress Work

- None for the requested source-browser plugin integration.
- The Compose network emitted a non-fatal `Resource is still in use` removal warning and Docker reported existing orphan backend containers; the frontend container still started successfully.

## Files Added, Modified, Renamed, Or Removed

- Modified: `SSOT_VERSION`.
- Modified: `docs/HANDOFF.md`.
- Modified: `web/src/components/ui/appstudio-domain-pages.tsx`.
- Modified: `web/src/components/ui/appstudio-source-browser.tsx`.
- Modified: `web/src/components/ui/appstudio-workbench.tsx`.
- Modified: `web/src/components/ui/read-only-code-viewer.tsx`.
- Modified: `web/src/components/ui/studio-domains.module.css`.
- Modified: `web/src/components/ui/studio-domains.test.tsx`.
- Modified: `web/package.json` and `web/package-lock.json`.
- Modified: `web/src/i18n/locales/en-US/appstudio.json`.
- Modified: `web/src/i18n/locales/zh-CN/appstudio.json`.
- Existing staged change preserved: `ssot` submodule pointer.
- Existing user/session changes preserved in AppStudio source, tests, API client, permissions, localization, `web/src/App.tsx`, and runtime investigation documentation.

## Key Architectural Or Design Decisions

- The Demo HTML is the visual source of truth; released S1/S2 remains the business and contract source of truth.
- AppStudio follows the same global light/dark system theme as other OmniMAM modules; Demo V4 remains the layout and density reference, not an independent color theme.
- Build, Release, and Runtime Instance histories are secondary detail data and open from compact buttons in dialogs instead of occupying permanent page height.
- The desktop workbench is chat-left and Preview/source-right. Mobile uses chat, Preview, and source tabs.
- Preview embeds only an eligible absolute HTTP(S) `display_ref`; no endpoint rewriting or infrastructure disclosure is allowed.
- No mock lifecycle steps, per-row status fan-out, new backend contract, or Runtime administration drawer will be added.
- `react-arborist` owns only file-tree presentation and interaction; existing AppStudio source list/content APIs, permissions, revision selection, query keys, and error states remain authoritative.
- The existing CodeMirror 6 dependency remains the code-viewer foundation; no second editor framework will be introduced.

## API, Schema, Dependency, Or Configuration Changes

- No API, schema, permission, error code, or generated client change is planned for the visual migration.
- Added `react-arborist` for the virtualized accessible file tree and direct CodeMirror CSS, HTML, and JavaScript language packages for source highlighting.
- `SSOT_VERSION` now matches the already-updated `ssot` submodule pointer.

## Verification Performed And Remaining Checks

- Performed: SSOT tag/commit verification and targeted contract inspection; `npm test -- src/components/ui/studio-domains.test.tsx` (16 passed); `npm test -- src/components/ui/appstudio-agent-stream.test.ts` (5 passed); `npm run typecheck -- --pretty false`; `npx stylelint src/components/ui/studio-domains.module.css`; and `git diff --check` for task files.
- Performed browser QA: authenticated create page; global light/dark theme colors; model selector and toolbar contrast; removed helper text; lifecycle dialogs at desktop and mobile widths; visible layout and overflow.
- Remaining: none for the requested Compose fix; later-phase Runtime administration remains out of scope.

## Outstanding Tasks

- Expand AppStudio migration only in a later phase after product scope is confirmed.
- Runtime administration drawer and Demo-only mock runtime data remain explicitly out of scope for this phase.

## Known Issues And Risks

- The worktree contains pre-existing uncommitted AppStudio Runtime diagnostics, SSE, generated client, permission, localization, and documentation changes; they must not be reverted.
- A valid `display_ref` may still refuse iframe embedding through runtime response headers. The UI must retain an external-open fallback.
- The Demo includes mock aggregate runtime data that is not present in the application list contract and must not be reproduced as real data.
- The local dev server is still running on port `4173` for authenticated browser QA and can be stopped after that check.

## Exact Recommended Next Step

Read docs/HANDOFF.md before the next AppStudio phase; do not repeat the completed source-browser integration.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
