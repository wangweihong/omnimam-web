# Project Handoff

## Current project goal

Consume released SSOT `spec-v1.7.0` and deliver a usable workflow canvas based on the typed `workflow-canvas` contracts. The editor follows the Infinite Canvas workspace composition while using maintained open-source graph primitives instead of custom geometry and event handling.

## Completed in this session

1. Updated the `ssot/` submodule to released tag `spec-v1.7.0` at commit `1090a2531d07283d96475b3af8ffee8367697041` and synchronized `SSOT_VERSION`.
2. Regenerated the workflow-canvas and SSE clients from the pinned S2 contracts.
3. Replaced the legacy canvas engine with `@xyflow/react` 12.11.2 for pan, zoom, selection, typed handles, edges, controls, and minimap behavior.
4. Rebuilt the editor around `NodeDefinition`, stable typed ports, schema-driven configuration, revisioned drafts, optimistic autosave/conflict recovery, validation, immutable publishing, scoped runs, cancellation, retry, and run/node projections.
5. Rebuilt the canvas list as the standard management table with search, visibility filtering, pagination, creation, deletion, and v1.7 permissions.
6. Added Canvas SSE routing and cache keys for `canvas.run.*` and `canvas.node.*` through the shared user event stream.
7. Migrated frontend capabilities to `workflow.canvas.*` and `workflow.run.*`, with temporary aliases for the deployed legacy `canvas.*` permissions.
8. Added v1.7 Vite mocks, complete `zh-CN` / `en-US` copy, graph/connection tests, and Canvas SSE parsing tests.
9. Reworked the editor to match the Infinite Canvas composition: full-board workspace, floating top controls, inline node configuration, overlay node catalog, and overlay node/run/validation inspector.
10. Fixed the deployed layout that previously collapsed the desktop canvas to a short horizontal strip. The canvas now fills the entire workspace.
11. Fixed narrow-screen canvas mode to retain a 64px vertical navigation rail, occupy exactly the remaining viewport, keep drawers inside the board, and use compact accessible icon actions without clipped text.
12. Built and deployed image `frontend:spec-v1.7.0-canvas` to `http://127.0.0.1:9990` against the real API at `127.0.0.1:8080`.
13. Removed the empty NodeDefinition catalog as a central canvas blocker. An empty registry now leaves the infinite board unobstructed; the catalog drawer retains the actionable empty-state details.

## Files added, modified, or removed

- Added: `web/src/components/ui/workflow-canvas.tsx`, `web/src/components/ui/workflow-canvas.test.ts`.
- Rebuilt: `web/src/pages/CanvasEditor.tsx`, `web/src/pages/Canvases.tsx`.
- Regenerated: `web/src/shared/api/generated/workflow-canvas-client.ts`, `web/src/shared/api/generated/sse-client.ts`.
- Modified integration: `web/src/App.tsx`, auth features, query keys, realtime provider/tests, UI exports, and Dialog overlay ref forwarding.
- Modified UI/dev support: canvas locale catalogs, `web/src/styles/components.css`, `web/scripts/task-center-mock.ts`, `web/vite.config.ts`, and `web/tsconfig.tsbuildinfo`.
- Version/documentation: `ssot` submodule pointer, `SSOT_VERSION`, and this handoff.

## Key architectural and design decisions

- `@xyflow/react` owns infinite-canvas mechanics. The referenced Infinite Canvas project informed the spatial composition; this repository still owns OmniMAM controls, nodes, and contract workflows.
- `NodeDefinition` is the only node catalog source. The frontend does not invent node types, execution handlers, URLs, credentials, states, or contract fields.
- `workflow-canvas.tsx` owns node rendering, graph conversion, connection validation, cardinality enforcement, cycle prevention, and JSON-schema form controls. Pages own API workflows and route state.
- Draft JSON stores only the released `CanvasGraph` shape. Runtime statuses and Artifact previews are projections.
- Autosave uses the expected draft revision and never overwrites conflicts silently. Runs always pin a published version and explicit execution policies.
- Desktop and mobile both render the board as the primary surface. Catalog and inspector panels overlay the canvas instead of shrinking it into a center column.

## API, schema, and configuration changes

- SSOT advanced from `spec-v1.6.5` to `spec-v1.7.0`.
- Generated clients consume `/api/v1/node-definitions`, revisioned `/api/v1/canvases`, immutable CanvasVersion APIs, scoped `/api/v1/canvas-runs`, FlowRun/NodeRun queries, cancellation, and retry.
- SSE types include Canvas run/node events and identifiers.
- Frontend permissions use `workflow.canvas.read/edit/publish/delete` and `workflow.run.create/read/cancel/retry`.
- No handwritten backend contract, database schema, error code, permission code, or business state was added.

## Verification results

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm test -- --run`: passed, 8 files and 19 tests.
- Production Docker build: passed and deployed to `9990`.
- `git diff --check`: passed.
- Real desktop deployment: canvas/studio measured `1360x900` in a `1440x900` viewport with no page overflow.
- Real mobile deployment: page measured exactly `390x844`; canvas filled the remaining `326x844`; drawer measured `302px` and stayed inside the viewport; all seven toolbar actions measured `32px` with `aria-label` values.
- Mock desktop workflow: four typed nodes, inline configuration, edges, controls, minimap, and floating tools rendered successfully.
- Empty-catalog blocker removal: typecheck, 19 tests, i18n, production build, and deployment passed. Browser reconnection was unavailable after the final redeploy, so this last DOM change was not re-screenshoted automatically.

## Remaining work

1. Register real v1.7 `NodeDefinition` records in the backend. `GET /api/v1/node-definitions` currently returns `{"total":0,"items":[]}`; the board remains accessible, but users cannot add or execute nodes until the catalog is populated.
2. Remove temporary legacy `canvas.*` permission aliases after `/api/v1/me` returns released v1.7 permission codes.
3. Validate real NodeDefinition schemas, Artifact preview references, revision conflicts, SSE replay, and run progression after definitions are registered.
4. Add backend-backed E2E coverage for draft, publish, run, cancel, retry, and Artifact output workflows.

## Known issues and technical debt

- The production JS bundle is about 1.42 MB before gzip and still triggers Vite's 500 kB chunk warning. Route-level code splitting remains a separate task.
- The currently deployed backend exposes v1.7 routes but has no registered node definitions. This is backend data/provisioning, not a frontend layout fallback; the frontend intentionally does not fabricate execution capabilities.
- NodeDefinition details are loaded once per unique type/version because v1.7 has no batch detail endpoint.
- The Vite mock demonstrates run states but does not simulate continuous SSE progress or real Artifact previews.

## Recommended next task

Register backend-owned v1.7 NodeDefinitions from real execution capabilities, then run the deployed frontend end to end against draft revision conflicts, publish, scoped runs, Canvas SSE events, and Artifact outputs. Do not change the frontend contract shape or add fake production nodes to work around an empty registry.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
