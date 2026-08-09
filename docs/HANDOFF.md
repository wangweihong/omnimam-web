# Handoff

## Current Goal And Status

- Goal: fix duplicate `Last-Event-ID` headers in the global and AppStudio Invocation Fetch SSE clients so reconnects send one canonical cursor.
- Status: implementation, focused verification, production build, and local frontend deployment complete.
- SSOT: `spec-v1.20.0` at `0e6300c8e776df08972a229f48775ed71ad5bff9`; submodule and `SSOT_VERSION` match.

## Work Completed In This Session

- Confirmed the failing global SSE retries contain merged values such as `Last-Event-ID: 444, 457`.
- Traced the merge to a case-sensitive JavaScript object mismatch: application code initialized `Last-Event-ID`, while `@microsoft/fetch-event-source` mutates lowercase `last-event-id` after receiving an event ID.
- Confirmed the released global SSE contract accepts one optional positive integer cursor and the AppStudio Invocation stream accepts one canonical non-negative decimal cursor.
- Added regression expectations for the lowercase library-owned key; both target tests failed against the old uppercase implementation as expected.
- Changed the global Realtime Provider and AppStudio Invocation stream initializers to `headers["last-event-id"]`, so library reconnect updates overwrite the existing property instead of creating a second case variant.
- Preserved the existing uncommitted AppStudio stream retry/degraded-polling changes.
- Built `frontend:sse-cursor-fix`, recreated only `omnimam-frontend`, and reloaded the authenticated local AppStudio page on the new asset `index-CjFEW8zz.js`.

## Current In-Progress Work

- None.

## Files Added, Modified, Renamed, Or Removed

- Modified for this fix: `web/src/shared/realtime/realtime-provider.tsx`.
- Modified for this fix: `web/src/shared/realtime/realtime-provider.test.ts`.
- Modified for this fix within an already-dirty file: `web/src/components/ui/appstudio-agent-stream.ts`.
- Modified for this fix: `web/src/components/ui/studio-domains.test.tsx`.
- Modified: `docs/HANDOFF.md`.
- Existing unrelated or earlier-session modifications preserved: `docs/real-user-test-appstudio-agent-2026-08-05.md`, `web/src/components/ui/appstudio-agent-stream.test.ts`, `web/src/components/ui/appstudio-domain-pages.tsx`, and `web/tsconfig.tsbuildinfo`.
- No files added, renamed, or removed.

## Key Architectural Or Design Decisions

- Keep the released HTTP contract unchanged. Header field names are case-insensitive on the wire; lowercase is required only to match the Fetch SSE library's exact JavaScript object key.
- Fix both current call sites using `@microsoft/fetch-event-source`; leaving the Invocation stream uppercase would retain the same reconnect defect there.
- Do not make the backend choose one value from a merged cursor list because that could repeat or skip events.

## API, Schema, Dependency, Or Configuration Changes

- No API path, request value, response schema, dependency, permission, error code, or persistent configuration changed.
- Local runtime deployment now uses image `frontend:sse-cursor-fix` for `omnimam-frontend`.

## Verification Performed And Remaining Checks

- Pre-fix regression run failed exactly on the two uppercase Header expectations.
- Passed `npm test -- src/shared/realtime/realtime-provider.test.ts src/components/ui/appstudio-agent-stream.test.ts src/components/ui/studio-domains.test.tsx`: 24/24.
- Passed `npm run typecheck -- --pretty false`.
- Passed `npm run build`, including Vite production build and list/table contract checking; existing large-chunk warnings remain.
- Docker image build passed, including lint, style governance/audit, production build, and container export.
- Verified the deployed bundle contains lowercase `last-event-id` initialization in both target streams.
- Verified the refreshed authenticated AppStudio page loads successfully from the new bundle with no `SSE connection rejected` browser log; the controlled in-app reconnect completed with HTTP 200 and no malformed merged Header.
- Passed `git diff --check`.
- Remaining operational action: browser tabs that loaded the old bundle must be refreshed or closed; JavaScript already in memory cannot be replaced by the container update.

## Outstanding Tasks

- No code work remains for this cursor-header defect.
- Refresh any pre-deployment AppStudio tabs, then retry the normal project-creation flow.

## Known Issues And Risks

- An older external browser tab is still retrying `Last-Event-ID: 444, 457` about every 15 seconds and will continue until that tab reloads or closes.
- The repository contains earlier AppStudio retry-policy and documentation changes that are outside this focused fix and were intentionally preserved.

## Exact Recommended Next Step

Reload the affected AppStudio browser tab so it downloads `index-CjFEW8zz.js`, retry project creation, and confirm the API log no longer contains a comma-separated `Last-Event-ID` value for that client instance.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
