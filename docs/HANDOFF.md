# Project Handoff

## Current project goal

Render ComfyUI workflow test-run execution details from the canonical Task Center DAG while retaining the existing temporary-preview and selected-output behavior.

## Completed in this session

1. Replaced the test-run detail's manual fetch state with React Query for the Application Platform run, Task Center DAG detail, and DAG AtomicTasks.
2. Made DAG status, progress, active node, latest error, and node execution summaries authoritative when a DAG is bound.
3. Added a reusable execution-step list based on `buildDAGWorkbenchModel`, showing node order, localized name, status, progress, attempts, retries, duration, and latest Task Center error.
4. Kept the Application Platform `run.steps` list as a compatibility fallback only when canonical DAG detail cannot be loaded.
5. Added an explicit DAG loading state and fixed terminal headers so a failed run no longer falls back to `等待调度`.
6. Added stable responsive horizontal scrolling and fixed grid dimensions for the richer step list.
7. Added component coverage proving released `execution_nodes` values override local AtomicTask aggregation.
8. Preserved the existing selected-output collection, temporary previews, DAG detail navigation, external input/output parameter node highlighting, and click-again-to-clear behavior.
9. Changed workflow-test detail data from React Query `initialData` to `placeholderData`, so the lightweight list row cannot suppress the detail request during the global 10-second stale window; generated preview descriptors now load reliably.
10. Removed inline preview rendering from the test-run detail. Each generated image or text preview now has its own node-specific button and opens in a single-output modal.

## Files modified

- `web/src/components/ui/dag-run-workbench.tsx`
- `web/src/components/ui/dag-run-workbench.test.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/shared/query-keys.ts`
- `web/src/styles/components.css`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/src/i18n/locales/zh-CN/task-center.json`
- `web/src/i18n/locales/en-US/task-center.json`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

No files were added or removed.

## Key architectural and design decisions

- Task Center DAG detail and `execution_nodes` are the UI's execution-state facts. Application Platform run fields are used only before DAG binding or as compatibility fallback.
- The generic DAG component only consumes released Task Center fields. It does not index undeclared provider-specific keys from `AtomicTask.output`.
- Provider queue state remains available through the legacy Application Platform step fallback until the public contract is revised.
- The step grid is a compact operational table with stable columns and horizontal overflow, matching the existing Task Center workbench model.
- Test runs continue to create only selected temporary previews, never Artifact or Asset records.
- Workflow-test list rows remain lightweight. They may be used as visual placeholders, but only the detail endpoint supplies preview buttons and content.

## API, schema, and configuration changes

- No endpoint, generated client, request field, permission, event, dependency, or runtime configuration changed.
- Added a local React Query key for workflow-test detail reads.
- Added Task Center locale entries for DAG execution loading and empty states.
- The released Application Platform `steps` field remains supported as fallback; removal requires a future SSOT contract change.

## Verification

- Full Vitest suite passed: 17 files, 73 tests.
- `npm run typecheck` passed.
- `npm run check:i18n` passed.
- `npm run build` passed with the existing large-chunk warning.
- Rebuilt and restarted Web with local image `omnimam/frontend:codex-taskcenter-source` on `http://127.0.0.1:9990`.
- Browser verification confirmed the latest failed test-run detail shows `失败`, 67%, and canonical rows for success, failure, and blocked nodes instead of `等待调度`.
- The detail displayed the DAG-projected attempt count, retry count, duration, and latest error, and its DAG link opened the matching failed `poll` node log view.
- No new page errors were observed during the rebuilt-page verification.
- Browser verification on successful run `2f4c1480-1a55-40a5-9480-4c5314bf0010` confirmed two independent preview buttons for nodes 189 and 16. The node 16 image modal loaded the expected `1088 x 1920` image without displaying previews inline.

## Remaining work

1. Run a new workflow test when an execution side effect is desired and verify selected output previews still exclude unselected output nodes.
2. Remove the compatibility step fallback only after a future released SSOT change.
3. Commit only when explicitly requested.

## Known issues and technical debt

- Production build output retains the existing Vite large-chunk warning.
- Provider-specific queue and prompt details cannot be added to the canonical DAG list until Task Center exposes them through a released typed contract.

## Recommended next task

Execute one new selected-output workflow test when authorized, then prepare coordinated server and Web commits when requested.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
