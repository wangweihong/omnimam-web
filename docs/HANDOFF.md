# Project Handoff

## Current project goal

Keep the ComfyUI workflow test-run flow concise and traceable from its detail dialog into the Task Center DAG group.

## Completed in this session

1. Updated `ssot` and `SSOT_VERSION` to local released `spec-v1.7.6` commit `a6e36d07554459ec3ee3cf308563857212f624cb`.
2. Regenerated the Application Platform client for required test-run `outputs` and detail `output_snapshot`.
3. Loaded input and output candidates together for the selected ComfyUI engine; only extractable image/text candidates are offered for trial preview collection.
4. Added independent output checkboxes to API workflow node output rows while preserving input override checkboxes.
5. Defaulted new runs and legacy history reuse to all currently valid outputs; new history snapshots restore their exact selected outputs.
6. Added selected-output summary, unavailable historical-output handling, mandatory-at-least-one-output validation, and output snapshot display in run details.
7. Updated Dagre node height calculation for variable output row counts so the new controls do not reintroduce overlap.
8. Updated the development mock to preserve `output_snapshot` and omit it in lightweight list projections.
9. Added Chinese and English text for input/output parameter selection.
10. Added a test-run detail link to its Task Center DAG group and removed the engine instance UUID and region from the visible summary.
11. Differentiated test-run graph selections: blue identifies input overrides and green identifies collected outputs across checkboxes, row accents, hover, and selected backgrounds.
12. Added external parameter-to-node click linkage: clicking an input row highlights its workflow node in blue, while clicking an output card highlights its node in green without moving the canvas.
13. Kept click linkage outside React Flow render state; the graph applies and switches highlight classes through an imperative component handle without rebuilding nodes.
14. Strengthened the clicked-node treatment for fit-to-view canvases: non-target nodes dim, while the target gains a thick semantic border, larger halo, slight scale, raised stacking, and a solid blue/green title bar.
15. Made external parameter activation toggleable: the first click highlights its node, a second click on the same parameter clears it, and clicking another parameter switches the highlight.

## Files added or modified

- `SSOT_VERSION`, `ssot`
- `docs/HANDOFF.md`
- `web/scripts/task-center-mock.ts`
- `web/src/components/ui/comfy-workflow-graph.tsx`
- `web/src/components/ui/comfy-workflow-graph.test.ts`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/shared/api/generated/application-platform-client.ts`
- `web/src/styles/components.css`
- Application Platform and common locale files for `zh-CN` and `en-US`.
- `web/tsconfig.tsbuildinfo` refreshed by TypeScript verification.

## Key architectural and design decisions

- Input and output selections use separate state and callbacks; output identity is the released `node_id + output_index` pair.
- The server-projected `extractable` flag is authoritative. Web further limits trial previews to image/text because collect_preview only stores those lightweight descriptors.
- Output choices are rendered on the corresponding graph output rows and summarized below the canvas; at least one valid output is required.
- Node layout uses the same input/output row counts for Dagre dimensions and React Flow top-left positioning.
- Test runs remain temporary-preview workflows and never create Artifact/Asset records.
- Test-run details use the released nullable `dag_task_group_id` to navigate to `/task-center/dags/:id`; no client-only relationship is inferred.
- Input/output selection colors are presentation-only: blue is reserved for input overrides and green for output collection, without changing selection state or API payloads.
- External parameter clicks pass only a transient node ID and input/output kind through the graph handle; they do not alter React Flow node data, selection, layout, or request state.

## API, schema, and configuration changes

- `ComfyUIWorkflowTestRunCreateRequest.outputs` is required with at least one selection.
- `ComfyUIWorkflowTestRunDetail.output_snapshot` is available for details and history reuse.
- No new endpoint, permission, event, error-code number, dependency, or Web runtime configuration.
- The DAG detail link uses the existing `ComfyUIWorkflowTestRun.dag_task_group_id`; the API contract is unchanged.

## Verification results

- Full Vitest suite passed: 17 files, 69 tests.
- `npm run typecheck`, `npm run check:i18n`, production build, and `git diff --check` passed.
- Browser verification on the real workflow confirmed independent output toggling, selected-count updates, and 14 nodes with zero overlaps.
- Browser verification confirmed the test-run summary has three non-overlapping cells, omits engine UUID/region, and navigates to the matching Task Center DAG detail URL.
- Browser verification confirmed selected input checkboxes render blue (`rgb(37, 99, 235)`) and selected output checkboxes render green (`rgb(4, 120, 87)`), with matching row accents and independent selection behavior.
- Mounted component coverage verifies the graph handle adds and removes the matching React Flow highlight class without changing node count. Browser clicks confirmed output cards switch green highlight from node 16 to node 189 while all 14 workflow nodes remain visible.
- Browser style verification confirmed the selected output node uses full opacity, a 3px green border, green title bar, and `1.05` scale while other nodes dim to `0.22`; all 14 nodes remain rendered.
- Browser toggle verification confirmed the first click highlights node 16 and the second click clears all highlight classes, restores every node to opacity `1`, and preserves all 14 nodes.
- The existing local API container still serves the pre-change backend, so browser verification did not submit a real test run.
- The production build retains the existing large-chunk warning.

## Outstanding tasks

1. Rebuild/restart API Server and TaskWorker from the sibling Server changes so `output_snapshot_json` is migrated and selected-node filtering is active.
2. Rebuild/restart the frontend container on port `9990`.
3. Run one real test selecting a subset of output nodes and verify the detail output list contains no unselected node IDs.
4. Push the local `omnimam-spec` master and `spec-v1.7.5` / `spec-v1.7.6` tags before sharing consumer commits.

## Known issues and risks

- Until Server is deployed, the old API reports intermediate ports as extractable and ignores the new output snapshot field.
- Legacy historical runs have no output snapshot; reuse intentionally defaults to all outputs valid on the current engine.

## Recommended next task

Verify the DAG navigation and selected-output behavior against freshly deployed Server and Web images, then execute the selected-output end-to-end smoke test.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
