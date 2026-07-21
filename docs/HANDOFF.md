# Project Handoff

## Current project goal

Consume released `spec-v1.6.5` related-resource summaries directly in Web so user-facing lists and details show names/status without per-ID detail request fan-out.

## Completed in this session

1. Pinned `ssot` and `SSOT_VERSION` to released `spec-v1.6.5` commit `e3cbfef1ee55bc9a497a128bc202b1e0b44bd28f`.
2. Regenerated Task Center, Application Platform, Workflow Canvas, Asset Library, Model Management, AI Chat, and SSE clients. Added Workflow Canvas generation to the repository and included Model Management/AI Chat in `generate:clients`.
3. Updated Task Center relation fields to display readable names/status while preserving ID fallback and existing navigation.
4. Updated ApplicationRun detail to consume embedded application/version/template/engine/provider/task summaries.
5. Removed ApplicationRun Artifact `useQueries` fan-out. The table now renders the embedded Artifact projection and keeps Artifact/Asset navigation.
6. Updated AI Chat compatibility types and mappers to prefer Topic assistant/model and Assistant suggested-model summaries, with legacy list fallback.
7. Updated Asset Library UI to display current version number/status, Artifact producer name/status, Collection parent name, and pinned version number/status. AtomicTask/ApplicationRun navigation remains available from Artifact rows.
8. Updated Model Management compatibility fallback for required `provider_name`.

## Files modified or added

- SSOT/version: `ssot`, `SSOT_VERSION`.
- Generators/config: `web/package.json`, `web/scripts/generate-workflow-canvas-client.mjs`.
- Generated clients: Task Center, Application Platform, Workflow Canvas, Asset Library, Model Management, and AI Chat.
- Pages: `TaskCenter.tsx`, `ApplicationPlatform.tsx`, `AIChat.tsx`, `Assets.tsx`.
- Shared UI/API: ApplicationRun Artifact table/tests, Asset table, `ai-chat-compat.ts`, `platform.ts`.
- Existing user changes in `web/tsconfig.tsbuildinfo` were preserved rather than reverted.

## Key architectural decisions

- Generated clients remain the contract source. Compatibility adapters only normalize legacy endpoints and prefer released summary fields.
- Stable IDs remain navigation keys and fallback text; names/status from summaries are the primary display text.
- ApplicationRun Artifact rows are already a complete read projection, so Web must not fetch each Artifact separately.
- AI Chat continues loading model/assistant option lists for editing and selection; relation summaries prevent those lists from being required merely to label Topic/Assistant responses.
- Asset relation/lineage payloads now carry endpoint summaries and remain renderable by the existing generic technical table without extra requests.

## API, schema, and configuration changes

- `generate:clients` now includes Workflow Canvas, Model Management, and AI Chat in addition to the existing generated clients.
- Generated types include all one-hop summary schemas through `spec-v1.6.5`.
- No route, permission, runtime environment variable, or persistent frontend state format changed.

## Verification results

- `npm run generate:clients` completed successfully after updating the generator list.
- `npm run typecheck` passed.
- `npm run test` passed: 4 files, 5 tests.
- `git diff --check` passed.
- Per user direction, no additional frontend generation test pass was performed after the final focused changes.

## Outstanding tasks

1. Run a live browser smoke test against an API Server containing these backend projections when deployment validation is requested.
2. Add a dedicated CanvasRun detail route before exposing CanvasRun navigation from Artifact producer summaries; the current Web has Canvas editor routes but no run detail route.
3. Continue the independent thumbnail rendering work: the Asset table still uses media icons unless a released efficient thumbnail projection is added.

## Known issues and risks

- Old backend versions may omit summary fields; all updated views retain stable-ID or loaded-option fallbacks.
- Production bundle size and guarded real-E2E database setup remain separate existing concerns.
- No live browser, Playwright, or deployment smoke test was run in this session.

## Recommended next task

Validate the summary-enabled list/detail flows against a deployed `spec-v1.6.5` API, then resume the independent Asset thumbnail projection work.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
