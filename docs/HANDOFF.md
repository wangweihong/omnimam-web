# Handoff

## Current Goal And Status

- Goal: fix the incorrect asset, running-task, and storage statistics displayed on the workbench.
- Status: complete. All three workbench values now come from released, permission-gated contracts and focused verification passed.

## Work Completed In This Session

- Converted the supplied opaque-black 1774x887 image to a tightly cropped 1614x579 transparent PNG while preserving the logo, glow, bulb, and tagline.
- Replaced the login page lockup with the processed image in a stable responsive aspect-ratio container.
- Added a LoginPage regression assertion for the complete lockup's accessible name.
- Replaced the sidebar lockup with processed image assets; expanded/mobile states show the full lockup and collapsed state uses a derived transparent bulb `i` crop for clear recognition.
- Added an authenticated application regression assertion for the sidebar lockup's accessible name.
- Replaced the workbench's hard-coded asset and running-task counts with released Asset Library and Task Center list totals.
- Replaced the fabricated storage percentage/usage pair with the configured quota total from permission-gated StorageBackend data.
- Replaced hard-coded asset/running statistic descriptions with accurate bilingual labels and added focused API/mapping regression coverage.
- Read `skills/ssot-product-workflow/SKILL.md` and `web/AGENTS.md`.
- Updated the `ssot` submodule and `SSOT_VERSION` from `spec-v1.17.2` to released `spec-v1.18.0` at `b0de28e6b6d9462d95ae8e59a8412640047a218e`.
- Regenerated the AppStudio, user-model, and Agent TypeScript clients from the released contracts.
- Added explicit executable `agent.coding` model selection to quick and full project creation.
- Added v1.18.0 create fields: `initial_requirement`, `coding_model_selection`, and `idempotency_key`; handled `StudioApplicationCreateResponse.application`.
- Added application-scoped Coding Agent status and Invocation polling, chat instruction submission, cancellation, Task Center links, suspend/resume/replace controls, and source Revision restore.
- Exposed preview/runtime HTTP endpoints as accessible links and retained the existing Version, Build, Release, and rollback workflow.
- Added AppStudio permissions, query keys, bilingual UI strings, responsive styles, and focused interaction tests.
- Preserved the unrelated existing edits in `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Current In-Progress Work

- None.

## Files Added, Modified, Renamed, Or Removed

- Added: `web/src/assets/brand/omnimam-creative-intelligence-studio.png`, `web/src/assets/brand/omnimam-intelligence-mark.png`.
- Modified: `web/src/pages/LoginPage.tsx`, `web/src/pages/LoginPage.module.css`, `web/src/pages/LoginPage.test.tsx`, `web/src/App.tsx`, `web/src/App.test.tsx`, `web/src/styles/layout/index.css`, `docs/HANDOFF.md`.
- Modified for workbench statistics: `web/src/pages/Dashboard.tsx`, `web/src/pages/Dashboard.test.tsx`, `web/src/App.tsx`, `web/src/i18n/locales/zh-CN/canvas.json`, `web/src/i18n/locales/en-US/canvas.json`.
- Updated by TypeScript verification: `web/tsconfig.tsbuildinfo`.
- Modified: `SSOT_VERSION`, `docs/HANDOFF.md`, `web/src/App.tsx`, `web/src/shared/query-keys.ts`.
- Updated submodule pointer: `ssot` to `spec-v1.18.0`.
- Regenerated: `web/src/shared/api/generated/appstudio-client.ts`, `web/src/shared/api/generated/user-model-client.ts`, `web/src/shared/api/generated/agent-client.ts`.
- Modified: `web/src/components/ui/studio-domains.tsx`, `web/src/components/ui/studio-domains.module.css`, `web/src/components/ui/studio-domains.test.tsx`.
- Modified: `web/src/i18n/locales/zh-CN/appstudio.json`, `web/src/i18n/locales/en-US/appstudio.json`, `web/tsconfig.tsbuildinfo`.
- Existing unrelated modification preserved: `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Key Architectural Or Design Decisions

- Coding Agent operations use only the AppStudio application facade. Public Platform Agent APIs do not expose or operate AppStudio Coding Agents.
- Coding models are loaded with `usage: "agent.coding"`; creation requires explicit `USER_PROVIDER_MODEL` selection and has no implicit fallback.
- Restoring an Invocation uses `resulting_source_revision` plus the current source Revision, creating a new Restore ChangeSet without rewriting Session, Invocation, ChangeSet, or Revision history.
- Invocation updates use focused polling; no additional SSE infrastructure was introduced.
- Dashboard statistics use existing released list contracts and their authoritative `total` fields. Storage shows configured capacity because the released contract does not expose used-capacity or utilization aggregates.

## API, Schema, Dependency, Or Configuration Changes

- SSOT now pins `spec-v1.18.0` at `b0de28e6b6d9462d95ae8e59a8412640047a218e`.
- Added Web use of `appstudio.agent.read` and `appstudio.agent.operate`.
- Added generated v1.18.0 AppStudio Coding Agent and source restore request/response types and operations.
- No dependencies were added.
- No API, schema, dependency, or configuration changes were made for the workbench statistics fix.

## Verification Performed And Remaining Checks

- `cd web && npm test -- src/pages/LoginPage.test.tsx src/App.test.tsx`: passed, 23/23 tests.
- `cd web && npm run typecheck`: passed.
- `cd web && npx stylelint src/pages/LoginPage.module.css src/styles/layout/index.css`: passed.
- Desktop login browser check at 1280x720 passed: the transparent image loaded at 320x115, blended with the stage background without a black rectangle, and caused no horizontal overflow.
- Sidebar background compositing check passed for the full transparent lockup and the square collapsed-state bulb mark.
- Authenticated sidebar browser inspection remains unavailable because the current local browser has no signed-in session; no credentials were provided or used.
- `cd web && npm test -- src/components/ui/studio-domains.test.tsx`: passed, 10/10 tests.
- `git diff --check`: passed.
- Started the Web development server at `http://127.0.0.1:5174/` and confirmed the application and `/studio/appstudio` route load in the browser.
- Authenticated AppStudio interaction and responsive checks could not proceed because the browser was redirected to the login page and no user credentials were supplied.
- `cd web && npm test -- src/pages/Dashboard.test.tsx`: passed, 7/7 tests.
- `cd web && npm run typecheck`: passed after the workbench statistics change.
- `git diff --check`: passed after the workbench statistics change.
- `cd web && npm test -- src/App.test.tsx`: passed, 11/11 tests.

## Outstanding Tasks

- Optional real-user AppStudio verification after signing in remains from the prior completed task.

## Known Issues And Risks

- The initial tag fetch returned non-zero because the remote attempted to rewrite an unrelated existing `spec-v1.10.0` tag; `spec-v1.18.0` itself fetched and resolved successfully.
- Existing real-user testing reported platform/runtime blockers for source generation and builds. These may limit end-to-end browser verification but are outside this Web implementation.
- Invocation event display currently relies on 3-second polling rather than the optional generated SSE helper.
- Released Asset Library contracts expose StorageBackend quota but no used-capacity/utilization aggregate; the Dashboard therefore reports configured capacity and does not claim a usage percentage.
- Browser verification reached the local login page; authenticated AppStudio flows remain unverified in this session.

## Exact Recommended Next Step

No further workbench implementation is required. Optional next work is authenticated browser verification with a user that has asset, task, and storage permissions.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
