# Handoff

## Current Goal And Status

- Goal: implement the currently contract-safe phase of the AppStudio real-time conversation and source-browser plan.
- Status: complete for the currently released contract. Module splitting, the extracted AppStudio workbench, read-only source browsing, and API-neutral message presentation are implemented and verified.
- Blocked scope: released `spec-v1.18.0` has neither `list_studio_agent_messages` nor typed payloads for `stream_studio_agent_invocation_events`; persisted AppStudio messages and SSE are intentionally not implemented from guessed fields.

## Work Completed In This Session

- Read and applied `skills/ssot-product-workflow/SKILL.md` and `web/AGENTS.md`.
- Verified the pinned SSOT remains released `spec-v1.18.0` at `b0de28e6b6d9462d95ae8e59a8412640047a218e`.
- Replaced the 1282-line `studio-domains.tsx` implementation with a compatibility export entry and split Agent and AppStudio pages into domain modules without changing public exports or routes.
- Added a revision-scoped, read-only AppStudio source browser with a directory-first stable tree, local content loading, and protected/deleted/truncated/empty/binary states.
- Added desktop source/content/conversation workspace layout and narrow-screen source/conversation tabs.
- Extracted the AppStudio workbench into a dedicated presentational component while keeping queries and mutations in the page container.
- Exposed each source file's `content_digest` in the content header with overflow-safe presentation.
- Changed source restore invalidation to cover the application source query prefix, refreshing source state, file tree, and selected content.
- Extracted `ConversationMessageRow` with an API-independent display model; the Agent page now maps public `AgentMessage` values before rendering.
- Removed cross-domain client imports, schemas, confirmation branches, and helpers left by the mechanical module split.
- Preserved the unrelated existing edit in `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Current In-Progress Work

- None.

## Files Added, Modified, Renamed, Or Removed

- Added: `web/src/components/ui/agent-domain-pages.tsx`.
- Added: `web/src/components/ui/appstudio-domain-pages.tsx`.
- Added: `web/src/components/ui/appstudio-source-browser.tsx`.
- Added: `web/src/components/ui/appstudio-workbench.tsx`.
- Added: `web/src/components/ui/conversation-message-row.tsx`.
- Added: `web/src/components/ui/studio-domain-types.ts`.
- Modified: `web/src/components/ui/studio-domains.tsx`.
- Modified: `web/src/components/ui/studio-domains.module.css`.
- Modified: `web/src/components/ui/studio-domains.test.tsx`.
- Modified: `web/src/shared/query-keys.ts`.
- Modified: `web/src/i18n/locales/en-US/appstudio.json`.
- Modified: `web/src/i18n/locales/zh-CN/appstudio.json`.
- Modified by TypeScript verification: `web/tsconfig.tsbuildinfo`.
- Modified: `docs/HANDOFF.md`.
- Existing unrelated modification preserved: `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Key Architectural Or Design Decisions

- Coding Agent operations remain exclusively behind the AppStudio application facade; Web does not use the public Agent API for Coding Agent history.
- Invocation polling remains the released-contract fallback. No SSE transport is added until event envelope, payload, replay, and terminal semantics are released.
- Source browsing is read-only. There are no apply-change-set, edit, save, move, or delete controls.
- Source content queries include `source_revision`; restore invalidates the complete source prefix to prevent stale revision content.
- The shared conversation row consumes only a UI display model, leaving each domain responsible for mapping its own API type.

## API, Schema, Dependency, Or Configuration Changes

- No API, schema, permission, state, dependency, or configuration changes were introduced.
- No generated clients or SSOT pins were changed in this session.

## Verification Performed And Remaining Checks

- `cd web && npm run typecheck -- --pretty false`: passed after final workbench extraction.
- `cd web && npm test -- src/components/ui/studio-domains.test.tsx`: passed, 11/11 after final workbench extraction and digest coverage.
- `cd web && npm run stylelint -- --formatter compact src/components/ui/studio-domains.module.css`: passed.
- `cd web && npm run build`: passed; Vite production build and list-table contract check succeeded. The existing large-chunk warning remains non-fatal.
- `git diff --check`: passed.
- Confirmed Agent and AppStudio split modules import only their own generated domain clients.
- Confirmed SSOT pins, generated clients, dependencies, and public route exports were not changed.
- The development server at `http://127.0.0.1:4174/` returns HTTP 200.
- Browser reached `http://127.0.0.1:4174/` but redirected to login; authenticated desktop/mobile AppStudio visual verification remains unavailable without a reusable session. No credentials were read or guessed.

## Outstanding Tasks

- After a future released SSOT/backend update: regenerate clients, then implement AppStudio message history and typed SSE replay/reconnect behavior with dedicated tests.
- Perform authenticated desktop/mobile browser verification when a session is available.

## Known Issues And Risks

- Current AppStudio Coding Agent updates still use 3-second Invocation polling and display Invocation summaries, not persisted conversation messages.
- The current generated SSE operation is a JSON-oriented `Promise<string>` and is not safe for event-stream consumption.
- Authenticated workbench layout and interaction have not been visually verified in a browser during this session.

## Exact Recommended Next Step

When the AppStudio message-list and typed SSE contracts are released, update the SSOT submodule and `SSOT_VERSION`, regenerate the AppStudio client, and implement the gated message/SSE phase. Until then, the only available next check is authenticated desktop/mobile browser verification.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
