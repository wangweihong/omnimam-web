# Project Handoff

## Current project goal

Fix ComfyUI Workflow conversion so selecting an engine renders the API Workflow, users choose exposed inputs/outputs on the graph, selected inputs use simple direct mappings with editable defaults, every unselected literal input remains fixed, and API nodes render dense parameters and connections without column shifts or raw JSON arrays.

## Completed work in this session

1. Read the required SSOT workflow and Web frontend implementation rules.
2. Verified the released Application Platform S1/S2 contract: candidates are resolved against the selected EngineInstance, and template input/output display names use the existing `label` fields.
3. Removed the conversion dialog's flat input/output and independent fixed-parameter candidate lists.
4. Added a full-width rendered ComfyUI API Workflow after engine selection, with no parameters selected by default.
5. Added node-level input/output checkboxes using the existing `ComfyWorkflowGraph` configuration API.
6. Made the selected-parameter panel appear only after the user selects an input or output on the graph.
7. Added selected-parameter panels with editable input/output display names and type-aware input default-value controls.
8. Made every unselected `exposable` input and every `fixed_only` input submit automatically through `fixed_parameters`; connected inputs are excluded.
9. Preserved template metadata, capability selection, and engine restrictions.
10. Added loading, no-engine, candidate-error, required-output, and empty API Workflow states.
11. Added responsive layout and forced React Flow to refit when the selection panel opens or closes.
12. Added focused coverage for graph selection, display names, and automatic fixed-parameter derivation.
13. Removed conversion-type and free-form JSON controls; selected inputs now submit deterministic `DIRECT` mappings.
14. Fixed the conversion dialog so its content scrolls independently to the bottom while the footer actions remain visible.
15. Verified the live flow against the local mock backend on desktop and a 390x844 mobile viewport.
16. Increased API node width and introduced a fixed selection/name/value grid so non-selectable parameters no longer shift into the wrong columns.
17. Added ellipsis, title text, minimum-width handling, and right-aligned values so long parameter names and values do not collide.
18. Replaced raw ComfyUI connection arrays, including hover titles, with localized readable references such as `节点 170 · 输出 28`.
19. Added regression coverage for connection previews and stable non-selectable parameter slots.

## Files added

- `web/src/components/ui/comfy-workflow-template-configurator.tsx`
- `web/src/components/ui/comfy-workflow-template-configurator.test.tsx`
- `web/src/shared/comfy-workflow-template-contract.ts`
- `web/src/shared/comfy-workflow-template-contract.test.ts`

## Files modified

- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/components/ui/comfy-workflow-graph.tsx`
- `web/src/components/ui/comfy-workflow-graph.test.tsx`
- `web/src/styles/components.css`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/src/i18n/locales/zh-CN/common.json`
- `web/src/i18n/locales/en-US/common.json`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- EngineInstance selection remains the trigger for candidate loading because S1/S2 requires candidates to be derived from that instance's current `object_info`.
- The initial post-engine state is the rendered Workflow only. Input/output selection is performed directly on graph nodes, and the adjacent configuration panel opens only after a selection exists.
- Unselected literal inputs are not discarded and do not require a second checkbox list; they are deterministically converted to fixed parameters with their current Workflow values.
- Display names are submitted through existing `ComfyUITemplateInput.label` and `ComfyUITemplateOutput.label` fields. Blank edited names fall back to the technical input/output name.
- Selected inputs expose type-aware default-value controls initialized from the Workflow candidate's current value; values are validated before submission.
- The frontend intentionally submits `DIRECT` for every selected input. Advanced conversion enums remain in S2 but are not exposed until SSOT defines type-specific configuration schemas; users never edit conversion JSON.
- The conversion dialog uses a max-content scroll grid so large Workflow sections contribute their real height; only the content area scrolls and the action footer remains fixed.
- The configurator is a reusable `src/components/ui` component rather than page-local visible controls.
- API node parameter rows always reserve a 16px selection column, including read-only rows, so names and values retain the same alignment in view and conversion modes.
- ComfyUI connection tuples remain unchanged in graph data and contracts; only their visual preview is converted to a localized node/output reference.

## API, schema, or configuration changes

- No API path, request field, response field, permission, error code, business state, dependency, or configuration changed.
- Conversion still calls `input-candidates` and `output-candidates` with `workflow_id + engine_instance_id`, then submits the existing `ComfyUIWorkflowConvertRequest`.

## Verification completed

- Focused configurator and fixed-parameter tests: 2 files, 4/4 tests passed.
- Full frontend suite: 34 files, 150/150 tests passed.
- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed; the existing large-chunk warning remains.
- `git diff --check`: passed.
- Browser desktop verification: engine selection loaded a 2-node full-width workflow with zero selected inputs/outputs and no parameter panel; selecting `seed` opened its configuration panel.
- Browser viewport verification: both nodes remained fully visible after the configuration panel changed the graph width.
- Browser mobile verification at 390x844: single-column layout, no horizontal overflow, editable display-name field worked.
- Browser parameter verification: selecting `seed` shows only display name and numeric default value; conversion type and JSON fields are absent.
- Browser scroll verification at 1280x720: content had a 356px scroll range, reached its maximum scroll position, and kept footer actions visible.
- Browser API Workflow verification: the 320px KSampler and SaveImage nodes render parameter names and values in stable columns with no overlap or horizontal overflow.
- Connection-reference rendering is covered by unit tests because the local mock API Workflow contains only literal inputs and no connection tuples.
- Local Vite development server is running at `http://127.0.0.1:5173/`.

## Remaining work

- No required implementation work remains for this request.

## Known issues and risks

- The production build retains the existing JavaScript chunk-size warning.
- The local mock record `workflow_video_experiment` reports API-ready while carrying an empty `api_workflow`; the UI now shows an explicit unavailable state instead of a blank graph.
- The local portrait Workflow mock does not exercise connected API inputs; validation against a real connected Workflow is still recommended in addition to the regression test.
- Untracked `docs/AGENTS.md.bk` predates this task and remains untouched.

## Recommended next task

Run one conversion against a real backend/ComfyUI instance with connected inputs and confirm both the readable connection references and the created template contract: selected inputs/outputs, edited labels/defaults, `DIRECT` mappings, and all unselected literal inputs under `fixed_parameters`.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
