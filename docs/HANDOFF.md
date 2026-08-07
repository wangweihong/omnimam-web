# Handoff

## Current Goal And Status

- Goal: update the pinned SSOT to `spec-v1.18.0` and implement the released AppStudio chat-driven Coding Agent workflow in the Web client.
- Status: complete. Implementation and focused automated verification passed; authenticated browser verification is blocked by the local login state.

## Work Completed In This Session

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

## API, Schema, Dependency, Or Configuration Changes

- SSOT now pins `spec-v1.18.0` at `b0de28e6b6d9462d95ae8e59a8412640047a218e`.
- Added Web use of `appstudio.agent.read` and `appstudio.agent.operate`.
- Added generated v1.18.0 AppStudio Coding Agent and source restore request/response types and operations.
- No dependencies were added.

## Verification Performed And Remaining Checks

- `cd web && npm run typecheck`: passed.
- `cd web && npm test -- src/components/ui/studio-domains.test.tsx`: passed, 10/10 tests.
- `git diff --check`: passed.
- Started the Web development server at `http://127.0.0.1:5174/` and confirmed the application and `/studio/appstudio` route load in the browser.
- Authenticated AppStudio interaction and responsive checks could not proceed because the browser was redirected to the login page and no user credentials were supplied.

## Outstanding Tasks

- Optional real-user verification after signing in: creation, chat iteration, preview, Revision restore, release controls, and mobile layout.

## Known Issues And Risks

- The initial tag fetch returned non-zero because the remote attempted to rewrite an unrelated existing `spec-v1.10.0` tag; `spec-v1.18.0` itself fetched and resolved successfully.
- Existing real-user testing reported platform/runtime blockers for source generation and builds. These may limit end-to-end browser verification but are outside this Web implementation.
- Invocation event display currently relies on 3-second polling rather than the optional generated SSE helper.
- Browser verification reached the local login page; authenticated AppStudio flows remain unverified in this session.

## Exact Recommended Next Step

Sign in to the local Web application and run the optional real-user AppStudio desktop/mobile workflow if additional end-to-end verification is required.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
