# Project Handoff

## Current project goal

Align the Provider Capability detail experience with `/home/wwhvw/桌面/可视化面板1/能力2.html`, and make engine capability selection a required part of Application Engine creation so a new engine is immediately bound to the selected compatible capability.

## Completed work in this session

1. Read the repository SSOT workflow, Web implementation rules, released application-platform S1/S2 contracts, architecture, permissions, errors, and the referenced HTML prototype.
2. Rebuilt the Provider Capability detail page’s right-hand content as a reusable contract-driven panel:
   - Model overview.
   - Operation tabs.
   - Model switching.
   - Variant selection when a model/operation has multiple variants.
   - Input parameter table with sequence, type, required/conditional state, defaults, constraints, and enum chips.
   - Cross-field constraint notice.
   - Unsupported-parameter tags.
   - Output field table.
   - Capability and variant notes.
3. Removed the old interactive parameter-form preview, which did not match the requested read-only prototype.
4. Added a shared paginated Provider Capability selector:
   - Filters by the selected `ApplicationEngineType`.
   - Uses single-selection checkboxes.
   - Reuses the same selector for manual binding creation and engine creation.
   - Manual binding mode only permits available `catalog + manual` capabilities.
   - Engine creation also exposes available `engine_binding + required_immutable` capabilities such as the ComfyUI runtime identity.
5. Added the required “Engine capability” field to new-engine creation:
   - Changing engine type clears the previous capability selection.
   - The authentication type now defaults to the first authentication mode supported by the selected engine type.
   - A preview icon appears after selection and opens the same reusable right-hand detail panel used by the Provider Capability detail page.
6. Changed the create action to “Create and bind”:
   - Manual catalog capabilities create the EngineInstance, then create an enabled binding with empty restrictions.
   - If manual binding creation fails, the newly created EngineInstance is deleted as a compensating rollback.
   - `required_immutable` capabilities rely on the released backend contract’s atomic system-managed binding created with the EngineInstance; the frontend does not call the forbidden manual binding API.
7. Expanded the local Seedance mock capability so browser QA exercises the real model, schema, constraint, output, and note layout.
8. Added component coverage for the reusable detail panel and selector policy.

## Files added, modified, or removed

### Added

- `web/src/components/ui/provider-capability-detail-panel.tsx`
- `web/src/components/ui/provider-capability-detail-panel.test.tsx`
- `web/src/components/ui/provider-capability-selector-dialog.tsx`
- `web/src/components/ui/provider-capability-selector-dialog.test.tsx`

### Modified

- `web/src/pages/ProviderCapabilities.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/components/ui/index.ts`
- `web/src/styles/components.css`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/scripts/task-center-mock.ts`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

### Removed

- `web/src/components/ui/provider-capability-preview.tsx`

## Key architectural and design decisions

- The detail page and engine-create preview render the same `ProviderCapabilityDetailPanel`; model/operation/schema presentation has one implementation.
- All displayed capability facts come from released `ProviderCapability` response fields. No Seedance-specific UI data is hard-coded in the component.
- The input/output tables include a sequence first column to comply with the Web detail-list rules while preserving the prototype’s scan-oriented layout.
- Provider Capability selection is a shared resource selector with search, pagination, selection state, empty/error/loading states, and no unrelated management actions.
- Engine capability is a required create-time UI parameter, not a new `EngineInstanceCreateRequest` field. The existing released `create_engine_instance` and `create_engine_capability_binding` contracts remain unchanged.
- Manual capability binding is a frontend-orchestrated two-call workflow with compensating rollback because the released S2 does not provide a combined create-and-bind endpoint.
- ComfyUI `required_immutable` binding remains backend-owned and atomic per `BR-AIAPP-189`; the frontend only requires the user to select the runtime capability and does not attempt a forbidden manual write.
- UI styling uses existing shadcn controls, repository variables, black/white icons, the 8px spacing system, and responsive table overflow.

## API, schema, or configuration changes

- No OpenAPI, generated client, backend schema, permission code, error code, business state, route, dependency, or runtime configuration changes.
- The local Vite mock data was expanded within the existing released `ProviderCapability` schema.

## Verification completed

- `npm run typecheck`: passed.
- Targeted component tests: 2 files, 4 tests passed.
- `npm run check:i18n`: passed.
- `npm run build`: passed.
- Full `npm test`: 27 files; 26 passed, 1 existing AssetMediaViewer file failed; 113 of 114 tests passed.
- `git diff --check`: passed.
- Browser QA against the local Vite mock confirmed:
  - Detail right panel renders model overview, operation/model controls, input/output tables, constraints, unsupported parameters, and notes.
  - New-engine dialog shows required Engine Type and Engine Capability fields.
  - BytePlus defaults to its supported `api_key` authentication type.
  - Capability selector is filtered to `byteplus_modelark` and supports checkbox selection plus confirmation.
  - Selecting a capability adds the right-side preview icon.
  - Preview dialog renders the same detail panel as the Provider Capability detail page.
  - Submitting a fully populated form created `Codex 绑定验证引擎`.
  - The engine binding panel immediately displayed a new `seedance-official` binding.
  - Success toast reported “Engine created and capability bound”.

## Remaining work

- No remaining implementation work for the requested Provider Capability detail redesign or engine create-and-bind flow.
- Run the same create-and-bind happy path and binding-failure rollback against a controlled real backend before production release.

## Known issues and technical debt

- The existing `AssetMediaViewer > shows a central replay action when playback ends` JSDOM test remains the sole full-suite failure; it is unrelated to this task and was already recorded before this session.
- The production build still emits the existing large JavaScript chunk warning.
- The combined manual create-and-bind behavior is not a backend transaction. The frontend compensates by deleting the just-created engine if binding fails; if both binding and rollback fail, the dialog preserves an explicit combined error for administrator recovery.

## Recommended next task

Add a backend integration/E2E test that forces `create_engine_capability_binding` to fail after EngineInstance creation and verifies compensating deletion, then verify the `required_immutable` ComfyUI path against the real backend.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
