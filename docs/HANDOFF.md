# Project Handoff

## Current project goal

Keep ComfyUI API workflow nodes separated in the workflow and trial-run canvases so selectable parameters remain visible and interactive.

## Completed in this session

1. Reproduced the issue on workflow `8c64e493-b37a-4e26-a0e5-c8ed05a9e80d` and measured two overlapping node pairs in the trial-run canvas.
2. Replaced the fixed node Y offset with positioning derived from each node's calculated height.
3. Aligned Dagre's node height model with the rendered header, output row, and 30px parameter rows.
4. Added React Flow `nodrag` and `nopan` interaction isolation to selectable parameter checkboxes.
5. Added regression coverage for node height calculation and mixed-height node separation.
6. Verified the fix against real local API data: 14 rendered nodes, zero overlaps, and a parameter checkbox successfully exposing its input control.

## Files added or modified

- `docs/HANDOFF.md`
- `web/src/components/ui/comfy-workflow-graph.tsx`
- `web/src/components/ui/comfy-workflow-graph.test.ts`
- `web/tsconfig.tsbuildinfo` refreshed by TypeScript verification.

## Key architectural and design decisions

- Dagre remains the layout engine; the fix corrects the dimensions and coordinate conversion rather than introducing a second layout path.
- API node width remains 280px. Layout height is 103px of fixed node chrome plus 30px per input parameter.
- React Flow node positions are converted from Dagre center coordinates to top-left coordinates using the same computed dimensions supplied to Dagre.
- Checkbox state and parameter form behavior remain unchanged; only gesture isolation was added around the existing shadcn checkbox.

## API, schema, and configuration changes

- No API, schema, permission, error code, business state, dependency, or runtime configuration changes.

## Verification results

- Full Vitest suite: passed, 17 files and 68 tests.
- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed; the existing large-chunk warning remains.
- `git diff --check`: passed after the handoff update.
- Browser verification passed at `http://127.0.0.1:5174` with development mocks disabled and the real local API proxied through Vite.

## Outstanding tasks

1. Rebuild or restart the frontend container serving port `9990` so it uses the new production bundle; that port currently serves the previous static image.

## Known issues and risks

- The production build still reports the pre-existing warning for chunks larger than 500kB.
- Node layout constants must stay aligned with the `.comfy-workflow-node` row sizing if that CSS is changed later; regression tests protect the current layout model.

## Recommended next task

Refresh the frontend deployment on port `9990`, then repeat the workflow trial-run smoke test against the deployed bundle.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
