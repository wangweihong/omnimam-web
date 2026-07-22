# Project Handoff

## Current project goal

Keep the Task Center DAG run detail workbench complete and screen-adaptive against released SSOT `spec-v1.7.2`, leaving only real Server implementation and integration outside this repository.

## Completed in this session

1. Kept the asset thumbnail fix isolated in existing commit `8d11862`.
2. Pinned `ssot/` and `SSOT_VERSION` to `spec-v1.7.2` commit `7607cb2bd93f34a2cce8be8fddf8564529acff8a`.
3. Regenerated Task Center and Asset Library clients from released OpenAPI.
4. Completed the full-width DAG workbench, ELK Worker layout, read-only React Flow graph, status/search/exception filters, URL restoration, resizable/overlay inspector, task table and structured run data.
5. Switched node status and counts to `DAGTaskGroupDetail.execution_nodes`, with a read-only fallback for old responses and `node_key` support for dynamic fan-out tasks.
6. Added persistent node Events, recent-event HoverCard content, Attempt selection, permission-trimmed executor display, filtered/cursor logs, text log download and server-normalized timeline phases.
7. Added readable Artifact summaries while preserving IDs when the summary is absent or invisible.
8. Added `requestText` support to the API client/generator so `text/plain` downloads do not pass through JSON parsing.
9. Updated the Vite Task Center mock to the v1.7.2 DAG detail, events, timeline and log contracts.
10. Updated `zh-CN`/`en-US` catalogs, component styles, formal redesign documentation and frontend system design.
11. Added model and component tests for execution-summary precedence, `node_key` aggregation, failed-node URL restoration, events, logs/executor and exact timeline behavior.
12. Fixed DAG workbench screen adaptation: the graph now uses the full available workspace width and remaining desktop height, short screens no longer overflow fixed minimum heights, and tablet/mobile inspectors overlay the graph only when a node is selected.
13. Replaced stale `data-panel="graph|inspector"` responsive selectors with stable panel classes, removed the graph panel's fixed pixel minimum, and refit React Flow when its container changes size.
14. Closed node HoverCards while the inspector is active so mobile overlays do not obscure inspector content.
15. Rebuilt the local frontend as `frontend:dag-responsive` and recreated `omnimam-frontend`; `http://127.0.0.1:9990` now serves the responsive build.

## Files added, modified, or removed

- Added DAG workbench, observability, ELK Worker, HoverCard and read-only code viewer components with tests under `web/src/components/ui`.
- Modified Task Center page wiring, query keys, realtime invalidation, API client/generator, generated clients, mock server, locales, styles and test setup.
- Modified `web/src/pages/TaskCenter.tsx`, `web/src/components/ui/dag-run-workbench.tsx`, `web/src/styles/components.css` and generated `web/tsconfig.tsbuildinfo` for the responsive fix.
- Modified `web/AGENTS.md` to remove the fixed 20/80 detail-page rule.
- Added `docs/task-center-dag-run-detail-frontend-redesign.md`, updated `docs/frontend-system-design.md`, and refreshed this handoff.
- Updated `SSOT_VERSION`, the `ssot/` submodule pointer and this handoff.

## Key architectural and design decisions

- `DAGTaskGroupDetail.execution_nodes` is the node execution fact; AtomicTask pages remain the drill-down facts.
- Events and timeline use Task Center durable normalized APIs. SSE only invalidates queries and never becomes execution history.
- Logs remain Attempt-scoped, use Task Center authorization, and share filters between online reading and download.
- Event, log, timeline, Attempt and child-task failures remain local to their view or inspector tab.
- Artifact summaries are optional one-hop projections; the original Artifact ID is always retained.
- The same full-width operational workbench is retained under the OmniMAM design system; no duplicate detail layout or card-heavy variant was introduced.
- Desktop width no longer has a centered `1680px` cap, and height is derived from the existing workspace flex layout instead of viewport offset constants. At `<=920px`, the graph uses a bounded dynamic-viewport height; at `<=1080px`, the selected-node inspector is an overlay and does not shrink the graph.
- React Flow refits only when its container dimensions change or graph filters/layout change; normal user pan and zoom remain intact.
- No node-level retry, conditional edge, nested TaskGroup, subflow or Conductor-native UI was invented.

## API, schema, dependency, and configuration changes

- Consumes `GET /api/v1/dag-task-groups/{id}` as `DAGTaskGroupDetail`.
- Consumes DAG task `node_key`, events and timeline endpoints.
- Consumes Attempt log query/download and optional executor summary.
- Displays Task Center Artifact one-hop summaries backed by Asset Library batch resolution.
- DAG operations use released `task.group.operate`; optional `task_dag_workbench=false` disables the workbench.
- Frontend dependencies remain `elkjs`, `react-resizable-panels`, `@uiw/react-codemirror` and `@codemirror/lang-json` in addition to existing React Flow.

## Verification results

- `npm run typecheck`: passed.
- `npm test -- --run src/components/ui/dag-run-workbench.test.tsx`: passed, 1 file and 7 tests.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed.
- Production output keeps CodeMirror and ELK Worker in separate chunks.
- Existing bundle warning remains: main minified JS is about 1.91 MB and the ELK Worker is about 1.44 MB.
- In-app browser validation passed at `3840x900`, `2048x768`, `1440x900`, `1280x650`, `1024x768` and `390x844`: no horizontal overflow, ultrawide and desktop layouts fill the available workspace, the graph retains usable dimensions, and the mobile inspector overlay matches the graph bounds.
- No 1000-node fixture was executed.

## Remaining work

1. Implement and deploy the `spec-v1.7.2` Task Center/Asset Library endpoints and schema migrations in Server.
2. Return `task_dag_workbench` explicitly from `/api/v1/me` when rollout control is required.
3. Run manual product acceptance against the real Server once those endpoints are available.

## Known issues and risks

- Until Server deploys v1.7.2, events, exact timeline and logs may show local endpoint errors; the rest of the page remains usable.
- The main application bundle and ELK Worker are large; route-level splitting or a server-projected layout can be evaluated separately if delivery performance becomes a problem.
- Old DAG responses without `execution_nodes` use the compatibility fallback and cannot provide exact dynamic-node aggregation.

## Recommended next task

Implement and deploy the `spec-v1.7.2` Server contracts, then perform real-data Task Center DAG workbench acceptance without repeating completed Web implementation.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
