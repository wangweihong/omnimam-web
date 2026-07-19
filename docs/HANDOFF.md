# Project Handoff

## Current project goal

Unify EngineInstance management and resource selection so every engine list shares one canonical table while each workflow supplies only its selection constraints.

## Completed work in this session

- Added a shared `EngineInstanceTable` for canonical columns, UUID copy, endpoint display, statuses, selection states, accessibility, empty/loading states, and optional management actions.
- Expanded `EngineInstanceSelectorDialog` with fixed/all-type queries, filtering, search, refresh, pagination, single/multiple selection, clear-to-auto-routing, compatibility constraints, and visible disabled reasons.
- Migrated engine management, workflow import, compatibility validation, workflow test runs, template engine restrictions, and application runs to the shared table and selector.
- Removed the validation dropdown, test-run card selector, conversion checkbox list, and application-run free-form EngineInstance ID field.
- Restored the permission- and eligibility-gated `转换为应用模板` detail action after browser verification found the existing conversion dialog had no reachable UI entry.
- Added mandatory shared resource-list and selector rules to `web/AGENTS.md`.
- Completed authenticated browser smoke tests for engine management, workflow import, compatibility validation, workflow test runs, application runs, and conversion multi-select confirmation.

## Files added

- `web/src/components/ui/engine-instance-table.tsx`

## Files modified

- `web/src/components/ui/engine-instance-selector-dialog.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/styles/app.css`
- `web/AGENTS.md`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- Canonical EngineInstance columns live only in `EngineInstanceTable`; management actions are injected through its optional action slot.
- Selector dialogs never expose engine management actions. UUID copy remains an identity utility.
- Fixed-type workflows pass `engineTypeID="comfyui"`; application runs omit it and can filter all registered engine types.
- Ineligible engines remain visible but disabled with a user-facing reason.
- Single selection commits immediately; multiple selection uses explicit confirmation and retains selections across pages.
- Application runs may clear explicit selection and retain backend auto-routing.
- Template conversion is reachable only when the user has conversion permission and the active, supported, unconverted workflow has a compatible validation.

## API, schema, and configuration changes

- None. The implementation uses released engine list, engine type, workflow, runtime-form, and run contracts.

## Verification

- `npm run typecheck` passed after the final conversion-entry fix.
- `npm run build` passed; Vite retains the pre-existing large-chunk warning.
- `git diff --check` passed.
- Authenticated browser smoke tests confirmed shared management columns/actions, fixed-ComfyUI selectors for import/validation/test runs, all-type application-run selection, visible incompatible rows, management-action isolation, and conversion multi-select selection/confirmation with correct count feedback.

## Outstanding tasks

- None for the unified EngineInstance table and selector refactor.

## Known issues and risks

- The repository has no automated frontend browser test suite, so dialog nesting, clipboard access, keyboard selection, and responsive widths remain manual regression areas.
- Workflow detail still loads a bounded engine directory for resolving historical engine IDs to names; selection workflows no longer depend on that inline list.
- Vite reports the existing main JavaScript chunk above 500 kB; this is unrelated technical debt.
- Existing shadcn dialogs log a pre-existing `DialogOverlay` ref warning; migrated dialogs remained functional during smoke testing.

## Recommended next task

Add automated browser coverage for the shared EngineInstance selector's single-select, multi-select, disabled-reason, and pagination behavior.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
