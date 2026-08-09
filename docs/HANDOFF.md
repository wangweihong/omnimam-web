# Handoff

## Current Goal And Status

- Goal: update the Web repository to released SSOT `spec-v1.20.0` and implement the AppStudio Coding Agent SSE integration defined by that release.
- Status: complete. SSOT pin, generated contract, AppStudio message history, SSE transport, stable-ID merge, degradation fallback, and focused verification are finished.
- Current Web SSOT is `spec-v1.20.0` at `0e6300c8e776df08972a229f48775ed71ad5bff9`; submodule, tag, and `SSOT_VERSION` match.

## Work Completed In This Session

- Re-read the mandatory SSOT product workflow and Web implementation rules.
- Verified the task starts from a cleanly matched `spec-v1.18.0` submodule/`SSOT_VERSION` pair.
- Fetched and pinned `ssot` to released tag `spec-v1.20.0` (`0e6300c8e776df08972a229f48775ed71ad5bff9`) and updated `SSOT_VERSION`.
- Read the new AppStudio message-history and Invocation SSE implementation gate plus the directly referenced S1/S2 event semantics.
- Regenerated `web/src/shared/api/generated/appstudio-client.ts`; it now contains message DTOs, stable message IDs on Invocation, and the 12 typed SSE event envelopes.
- Added the dedicated AppStudio Invocation SSE transport with Bearer authentication, strict envelope/cursor validation, session-scoped `Last-Event-ID`, retry/degraded state, and abort on terminal event/application switch/unmount.
- Replaced normal AppStudio Agent/Invocation polling with persisted message history plus SSE cache updates; polling now runs only while an active stream is degraded.
- Wired stable `user_message_id`/`assistant_message_id` optimistic merge, message delta/final merge, terminal REST refresh, generation replacement refresh, and conversation rendering/actions.
- Preserved the unrelated edit in `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Current In-Progress Work

- None.

## Files Modified

- `docs/HANDOFF.md`
- `SSOT_VERSION`
- `ssot` (submodule pin)
- `web/src/shared/api/generated/appstudio-client.ts`
- `web/scripts/generate-appstudio-client.mjs`
- `web/src/components/ui/appstudio-agent-stream.ts`
- `web/src/components/ui/appstudio-agent-stream.test.ts`
- `web/src/components/ui/appstudio-domain-pages.tsx`
- `web/src/components/ui/appstudio-workbench.tsx`
- `web/src/components/ui/conversation-message-row.tsx`
- `web/src/components/ui/studio-domains.test.tsx`
- `web/src/shared/query-keys.ts`
- `web/src/i18n/locales/en-US/appstudio.json`
- `web/src/i18n/locales/zh-CN/appstudio.json`
- `web/tsconfig.tsbuildinfo` (updated by TypeScript/build verification)
- Existing unrelated modification preserved: `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Key Architectural Or Design Decisions

- Reuse the existing source workbench and API-neutral conversation row.
- Consume AppStudio SSE with the existing `@microsoft/fetch-event-source`, not the generated JSON response client.
- Keep polling only as connection-degradation fallback and abort streams on terminal state, application switch, or unmount.

## API, Schema, Dependency, Or Configuration Changes

- SSOT moved from `spec-v1.18.0` to released `spec-v1.20.0`; AppStudio generated types now expose message history and typed Invocation event envelopes.
- The generated JSON client intentionally skips `stream_studio_agent_invocation_events`; its schemas/types remain generated, while `appstudio-agent-stream.ts` owns streaming transport because the generic client consumes one-shot JSON responses.
- AppStudio conversation state uses REST history as the complete fact source; SSE only applies later ordered deltas/hints, and terminal events force REST refresh.

## Verification Performed And Remaining Checks

- Pin consistency check passed for submodule commit, declared commit, and tag target.
- `npm run generate:appstudio-client` completed successfully.
- `npm test -- src/components/ui/studio-domains.test.tsx`: passed, 12/12 after one fixture-only correction for unique stable Message IDs.
- `npm run typecheck -- --pretty false`: passed.
- `npm test -- src/components/ui/appstudio-agent-stream.test.ts src/components/ui/studio-domains.test.tsx`: passed, 14/14.
- `npm run check:i18n`: passed for 13 namespaces and 2 locales.
- `npm run build`: passed; Vite production build and list-table contract check succeeded.
- `git diff --check`: passed.
- Final submodule/declared commit/tag consistency check passed for `spec-v1.20.0`.

## Outstanding Tasks

- None for the requested implementation. An authenticated live-backend Network check can be performed when the matching Server implementation is running.

## Known Issues And Risks

- No authenticated live-backend SSE session was available in this task, so HTTP streaming/heartbeat behavior was verified through focused transport tests rather than a real Network trace.
- The existing non-fatal Vite large-chunk warning remains; this task did not change bundle splitting.

## Exact Recommended Next Step

Review the completed diff and, when a matching authenticated Server is available, confirm the Invocation request carries `Last-Event-ID` and closes after the terminal event in the browser Network panel.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
