# Handoff

## Current Goal And Status

- Goal: refactor the production AppStudio frontend from the approved `docs/demos/new-appstudio.html` prototype while conforming to released `spec-v1.23.0`, `spec-v1.23.1`, and `spec-v1.23.2` behavior.
- Status: current AppStudio overview/creation refactor slice is implemented and verified; authenticated production-page browser QA remains unavailable without a local login session.
- SSOT pin expected: `spec-v1.23.2` at `9e1bf2291dd1925e982a5dd728e05a27c334f8d9`.

## Work Completed In This Session

- Read the required SSOT workflow and Web frontend rules.
- Classified the work as an S0-to-production UI refactor plus released creation-state behavior integration; mock contracts and internal identifiers will not be copied into production.
- Established a focused implementation plan restricted to AppStudio source and directly related tests.
- Re-verified the `ssot` submodule and `SSOT_VERSION` both point to released `spec-v1.23.2` commit `9e1bf2291dd1925e982a5dd728e05a27c334f8d9`.
- Regenerated the AppStudio API client from the pinned OpenAPI, including the released `StudioApplicationCreateResponse` shape (`application` plus `dag_task_group_id`).
- Refactored the AppStudio creation canvas toward `docs/demos/new-appstudio.html`: full-width composer, supported application-type control, suggestion strip, and four-item recent application grid.
- Added a production initialization state that polls a `CREATING` application and prevents workbench queries until initialization reaches an editable state.
- Added missing AppStudio localization keys and focused tests for the new create payload, recent applications, and `CREATING` query gating.

## Current In-Progress Work

- None.

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`.
- Modified: `web/src/components/ui/appstudio-domain-pages.tsx`.
- Modified: `web/src/components/ui/studio-domains.module.css`.
- Modified: `web/src/components/ui/studio-domains.test.tsx`.
- Modified: `web/src/i18n/locales/en-US/appstudio.json`.
- Modified: `web/src/i18n/locales/zh-CN/appstudio.json`.
- Modified/regenerated: `web/src/shared/api/generated/appstudio-client.ts`.
- Existing prototype retained: `docs/demos/new-appstudio.html`.

## Key Architectural Or Design Decisions

- Reuse the current AppStudio page/component architecture, shadcn controls, TanStack Query, generated client, toast, and list system.
- Treat the standalone demo strictly as an S0 visual reference; formal behavior and types come only from released S1/S2 and the generated client.
- Keep user-facing terminology at StudioApplication / 应用 / Source Revision level; do not expose Workspace, GitLab Project IDs, DAG internals, credentials, or handler names.
- Preserve the approved light current-frontend styling while adopting the prototype's composed creation surface and recent-application layout.
- The standalone demo's creation canvas is visually refined to the current AppStudio 980px content baseline, with a full-width composer and balanced recent-application preview cards.

## API, Schema, Dependency, Or Configuration Changes

- Generated client now matches released `spec-v1.23.2`: create returns `application` and `dag_task_group_id`; no handwritten API, schema, permission, error code, dependency, or configuration was introduced.

## Verification Performed And Remaining Checks

- Passed for the standalone demo refinement: light AppStudio canvas, full-width 946px composer within the current viewport, four recent-application cards, and no horizontal document overflow.
- Passed: clicking a recent application opens the expected READY application workbench.
- Passed: final browser visual review and console check with zero console errors.
- Passed: AppStudio client generation, i18n namespace parity, and `src/components/ui/studio-domains.test.tsx` (17 tests).
- Passed: focused Stylelint for `studio-domains.module.css`, Web TypeScript typecheck, production Web build, and list-table contract check.
- Browser check reached the real OmniMAM login page with no authenticated local session; the production AppStudio route itself could not be visually inspected without bypassing authentication.

## Outstanding Tasks

- Perform authenticated browser QA for the production AppStudio overview and `CREATING` state when a local test session is available.
- Continue the next AppStudio workbench/list parity slice only after selecting a concrete prototype surface and matching released behavior.

## Known Issues And Risks

- The worktree already contains user changes in `SSOT_VERSION`, `ssot`, `web/tsconfig.tsbuildinfo`, and the untracked prototype; unrelated changes must remain untouched.
- The prototype contains mock-only controls and automation visualization; only formally supported behavior may move into production.
- Browser QA is currently limited by the real login boundary; no authentication bypass or fabricated session was used.

## Exact Recommended Next Step

With an authenticated local session, visually verify `/studio/appstudio` and a `CREATING` application at desktop and narrow widths; otherwise choose the next concrete AppStudio prototype surface for the following refactor slice.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
