# Handoff

## Current Goal And Status

- Goal: remember the AppStudio chat/create form's Coding model selection and default to the first available model when no preference exists.
- Status: complete for the Web implementation; focused test and typecheck pass. Historical AppStudio runtime investigation remains unresolved and is unrelated to this change.
- SSOT: `spec-v1.20.0` at `0e6300c8e776df08972a229f48775ed71ad5bff9`; submodule and `SSOT_VERSION` match.

## Work Completed In This Session

- Added a shared AppStudio Coding model preference key in `web/src/components/ui/appstudio-domain-pages.tsx`.
- Updated `CodingModelSelect` to restore a still-valid stored model, otherwise select the first available model, and persist explicit user changes. Storage failures gracefully fall back to normal form behavior.
- Applied the behavior to both the AppStudio quick-create chat box and the full create-project dialog.
- Added regression coverage for first-model defaulting and preference restoration in `web/src/components/ui/studio-domains.test.tsx`.
- Passed `npm test -- --run src/components/ui/studio-domains.test.tsx` (13/13) and `npm run typecheck -- --pretty false`.

- On 2026-08-09, logged in again through the real UI, reopened project `f4e5a318-eb77-5231-862c-dc98d08e490b`, and reconfirmed Generation 3's follow-up failed with `agent grant has expired` while source remained Revision 0.
- Replaced the Coding Agent through the supported UI, producing ready Generation 4.
- Submitted a fresh complete generation instruction requiring all files to be written to the AppStudio-mounted formal source workspace, with card creation, search, status/priority filtering, statistics, editing, deletion, and localStorage persistence.
- Confirmed `omnimam-taskworker` is continuously restarting and exits with `remote MCP public base URL and allowed origins must use HTTPS`.
- Traced the active invalid value to `/home/wwhvw/codespace/omnimam-server/deployments/docker-compose.yaml:315`, where the Task Worker receives `APISERVER_MCP_PUBLIC_BASE_URL: http://apiserver:8080`.
- After the user repaired the deployment, confirmed `omnimam-taskworker` stays Up and successfully resubmitted the complete Generation 4 request. The new invocation task is `4178ee2c-710c-4fef-9103-0de8cce8bb22` and reached `运行中`.
- Generation 4 task `4178ee2c-710c-4fef-9103-0de8cce8bb22` completed unsuccessfully with a precise runtime report: both MCP URLs were injected as `http://127.0.0.1:8080/...`, port 8080 is not listening inside the Coding Runtime container, and the Workspace MCP tools were not exposed.
- Inspected active Generation 4 container `omnimam-e77f1034-b105-4761-ac3b-6834ea513f3e`: its `opencode.json` contains `omnimam-workspace.url = http://127.0.0.1:8080/internal/appstudio/workspace-tool` and `enabled = false`, even though the individual source/change-set tools are marked true.
- Confirmed the deployment now defaults Task Worker `APISERVER_MCP_PUBLIC_BASE_URL` to loopback at `/home/wwhvw/codespace/omnimam-server/deployments/docker-compose.yaml:315`; the adjacent deployment documentation states remote Coding Runtime use requires an explicitly configured Runtime-reachable HTTPS Origin.
- Resumed from the live checkpoint and confirmed the next action is to inspect the persisted Generation 2 project in the real AppStudio UI; no new implementation or configuration change has been made yet.
- Re-authenticated through the real UI and reopened persisted project `f4e5a318-eb77-5231-862c-dc98d08e490b`.
- Confirmed Generation 2 ultimately failed with `validate agent invocation authorization: agent grant has expired` and no source files.
- Replaced the Coding Agent through the supported UI, creating ready Generation 3, and submitted the complete inspiration-board implementation request.
- Generation 3 invocation/task `8e3be12e-d198-4920-b5d5-0a39073c8592` completed successfully. The Agent reported creating `index.html`, `css/style.css`, and `js/app.js` under `/tmp/opencode/inspiration-board/`.
- Submitted a real follow-up iteration requesting title/description search and explicit writeback to the AppStudio-mounted source workspace. Its task is `f18ecb8d-d8f5-4d84-b23e-bb0692590e4d`.
- Logged in to `http://127.0.0.1:9990` as the task-provided administrator through the real login UI.
- Created AppStudio project `f4e5a318-eb77-5231-862c-dc98d08e490b` with prompt `创建一个可迭代的创意灵感看板，支持添加灵感卡片、按状态筛选，并展示简洁的统计摘要。`.
- Verified the project persists in the AppStudio project navigation and opens at `/studio/appstudio/f4e5a318-eb77-5231-862c-dc98d08e490b`.
- Submitted iteration instruction `在现有灵感卡片上增加高、中、低三个优先级，并在顶部增加按优先级筛选的控件。`.
- The first Generation 1 submission failed before invocation task submission because no active agent runtime binding was available.
- Used the supported `替换 Coding Agent` flow; Generation 2 became ready and accepted the same iteration instruction, which is now queued while its runtime is STARTING.
- Confirmed the failing global SSE retries contain merged values such as `Last-Event-ID: 444, 457`.
- Traced the merge to a case-sensitive JavaScript object mismatch: application code initialized `Last-Event-ID`, while `@microsoft/fetch-event-source` mutates lowercase `last-event-id` after receiving an event ID.
- Confirmed the released global SSE contract accepts one optional positive integer cursor and the AppStudio Invocation stream accepts one canonical non-negative decimal cursor.
- Added regression expectations for the lowercase library-owned key; both target tests failed against the old uppercase implementation as expected.
- Changed the global Realtime Provider and AppStudio Invocation stream initializers to `headers["last-event-id"]`, so library reconnect updates overwrite the existing property instead of creating a second case variant.
- Preserved the existing uncommitted AppStudio stream retry/degraded-polling changes.
- Built `frontend:sse-cursor-fix`, recreated only `omnimam-frontend`, and reloaded the authenticated local AppStudio page on the new asset `index-CjFEW8zz.js`.

## Current In-Progress Work

- Configure `OMNIMAM_MCP_PUBLIC_BASE_URL` to a Coding-Runtime-reachable HTTPS Origin, recreate API Server and Task Worker as required, replace the Coding Agent so its generated `opencode.json` is refreshed, then rerun generation and verify Source Revision, visible files, Preview, and one additional iteration.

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
- Real browser verification passed for login, project creation, project persistence, detail-page navigation, Coding Agent replacement, and iteration instruction acceptance.
- Real browser verification now also passes for a successful Generation 3 Agent invocation and acceptance of a second iteration instruction.
- Failed outcome check: after successful task completion and page reload, AppStudio still shows Source Revision `0`, no files, Preview `STOPPED`, and build/version actions disabled.
- The follow-up iteration remained `排队中` after repeated reloads while Generation 3 showed `IDLE`; no new source revision was created.
- Focused backend diagnostics confirmed Generation 1 had no active `agent_runtime_bindings` row at invocation time.
- Remaining: wait for the Generation 2 invocation to leave queued/STARTING, then verify successful completion, source revision/files, and that a subsequent iteration can modify the generated project.
- Remaining operational action: browser tabs that loaded the old bundle must be refreshed or closed; JavaScript already in memory cannot be replaced by the container update.

## Outstanding Tasks

- Inspect backend/runtime configuration responsible for mounting the AppStudio source workspace and importing invocation filesystem changes; this implementation is not present in the Web repository.
- Inspect scheduling for follow-up task `f18ecb8d-d8f5-4d84-b23e-bb0692590e4d`, which is queued despite the Generation 3 runtime reporting `IDLE`.
- After backend/runtime correction, rerun the queued search iteration, verify Source Revision > 0, source files, Preview, and one further source mutation.

## Known Issues And Risks

- Current primary blocker: the active Coding Runtime receives loopback MCP URLs and a disabled `omnimam-workspace` server. `127.0.0.1` resolves to the Coding Runtime container itself, not OmniMAM API Server, so ChangeSet application cannot occur.
- Current immediate blocker: `omnimam-taskworker` is in a restart loop because its configured MCP public base URL is HTTP while the running binary requires HTTPS. AppStudio invocations cannot leave the queue until the server deployment is corrected.
- Generation 1 failed with `Agent runtime failed before invocation task submission.` because an active runtime binding was not present.
- Generation 2 accepted the iteration after agent replacement but remained `STARTING` / `排队中` at the last check; the project exists and supports instruction submission, but successful code generation and source mutation are not yet proven.
- Generation 3 proves Agent invocation execution works, but its files were written only to `/tmp/opencode/inspiration-board/`; no AppStudio source revision was produced. This is the current primary blocker.
- The second Generation 3 invocation was accepted but remains queued while Agent state is `IDLE`, indicating a separate or related scheduling/state reconciliation defect.
- An older external browser tab is still retrying `Last-Event-ID: 444, 457` about every 15 seconds and will continue until that tab reloads or closes.
- The repository contains earlier AppStudio retry-policy and documentation changes that are outside this focused fix and were intentionally preserved.

## Exact Recommended Next Step

No further Web implementation is required for this request. The previous runtime deployment investigation remains outside this focused Web change and is preserved below under known issues.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
