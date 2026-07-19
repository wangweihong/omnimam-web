# Project Handoff

## Current project goal

Refine the Application Platform workflow detail canvas actions so each action appears in the correct workflow view and is aligned at the far right of the toolbar.

## Completed work in this session

- Moved the visual-to-API conversion action from the detail sidebar into the workflow canvas toolbar.
- Renamed the action to `转换为 API JSON`.
- Show the conversion action only while the `原始 Workflow` view is selected and the existing permission, source type, conversion status, and lifecycle constraints allow it.
- Show `试运行` only while the `API Workflow` view is selected and an API workflow exists with test permission.
- Right-aligned both contextual actions while keeping the workflow view selectors on the left.
- Preserved the existing conversion request, resource-version guard, toast feedback, reload behavior, and test-run dialog flow.

## Files modified

- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/styles/app.css`
- `web/tsconfig.tsbuildinfo` (updated by TypeScript verification)
- `docs/HANDOFF.md`

## Key architectural and design decisions

- Action visibility follows the currently selected canvas representation (`source` or `api`), not merely the presence of API JSON.
- Existing backend-driven permissions and workflow state checks remain authoritative; this change only relocates and narrows frontend presentation.
- The toolbar uses a reusable action class with `margin-left: auto`, allowing either contextual action to occupy the far-right position without disturbing the left-side view controls.

## API, schema, and configuration changes

- None.

## Verification

- `npm run typecheck` passed.
- `npm run build` passed; Vite retains the pre-existing large-chunk warning.
- `git diff --check` passed after formatting cleanup.

## Outstanding tasks

1. Smoke-test the workflow detail page with visual-only, converted visual, and API-imported workflow fixtures under users with and without convert/test permissions.
2. Review and stage the changes when ready.
3. Continue the previously pending authenticated Task Center `spec-v1.3.0` browser smoke tests and publish its SSOT release before integration.

## Known issues and risks

- The repository has no automated frontend test runner; this change is covered by typecheck/build and still needs authenticated browser smoke testing.
- Vite reports the existing main JavaScript chunk above 500 kB; this is unrelated technical debt.
- The previously integrated local Task Center SSOT `spec-v1.3.0` release may still need publishing to the configured remote for fresh-clone portability.

## Recommended next task

Run authenticated browser smoke tests for the two workflow toolbar states, then review and stage the coherent UI change.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
