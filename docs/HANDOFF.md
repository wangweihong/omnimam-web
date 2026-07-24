# Project Handoff

## Current project goal

Align the Web frontend with released SSOT `spec-v1.7.8` for the builtin ComfyUI ProviderCapability and immutable system-managed engine bindings.

## Completed in this session

1. Read the SSOT product workflow, released Application Platform S1/S2, architecture, and Web implementation rules.
2. Updated the `ssot/` submodule from `spec-v1.7.7` to `spec-v1.7.8` at commit `62a3eda58bc8f8cc34449be1eaa056cde3340200` and synchronized `SSOT_VERSION`.
3. Regenerated the Application Platform client with ProviderCapability `kind`, `origin`, and `binding_policy`, plus EngineCapabilityBinding `system_managed`.
4. Updated the Provider Capability catalog and detail page to show the new dimensions and explain why an `engine_binding` capability has no model, Operation, or Variant catalog.
5. Excluded required immutable engine-binding capabilities from template and manual binding selectors while preserving unavailable manual catalogs as visible disabled choices.
6. Rendered system-managed bindings as read-only, removed their edit/delete actions, and removed manual binding creation from ComfyUI engine details.
7. Updated the local mock with the builtin `comfyui-workflow-runtime`, automatic ComfyUI system binding creation, binding cascade deletion, immutable-write rejection, and ProviderCapability detail lookup.
8. Added policy tests for manual capability selection and system-binding mutation gates.

## Files modified

- `SSOT_VERSION`
- `ssot` submodule pointer
- `web/src/shared/api/generated/application-platform-client.ts`
- `web/src/shared/provider-capability-policy.ts`
- `web/src/shared/provider-capability-policy.test.ts`
- `web/src/pages/ProviderCapabilities.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/styles/components.css`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/src/i18n/locales/en-US/common.json`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/zh-CN/common.json`
- `web/scripts/task-center-mock.ts`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural or design decisions

- `engine_binding + builtin + required_immutable` is displayed as runtime identity, not as a Provider model catalog.
- Only `catalog + manual` capabilities enter user-managed ProviderCapability selectors; availability still controls whether a displayed manual catalog can be selected.
- `system_managed` is treated as a server-derived read-only projection. Web hiding is not a security boundary; the backend must continue rejecting all system-binding writes.
- ComfyUI has no manual binding creation entry because its concrete workflow capability remains sourced from workflow contracts and current `object_info`.

## API, schema, or configuration changes

- `SSOT_VERSION` now pins `spec-v1.7.8`.
- Generated `ProviderCapability` requires `kind`, `origin`, and `binding_policy`.
- Generated `EngineCapabilityBinding` requires `system_managed`.
- No API paths, request fields, errors, permissions, or business states were invented outside the released SSOT.

## Verification

- `npm run typecheck` passed.
- `npm run check:i18n` passed for 7 namespaces and 2 locales.
- `npm test -- --run` passed: 18 files, 75 tests.
- `npm run build` passed; Vite still reports the existing large-chunk warning.
- `git diff --check` passed.
- Local browser verification passed for the capability catalog, builtin ComfyUI detail, and read-only system binding UI.
- Local development server is available at `http://127.0.0.1:9991/` for this session.

## Remaining work

- Verify a real v1.7.8 backend atomically creates the required ComfyUI binding, reconciles existing instances, and rejects create/update/delete attempts for system bindings.
- Add page-level component coverage for ProviderCapability catalog/detail rendering and the immutable binding action state; current tests cover the policy functions.
- Retain the outstanding v1.7.7 component coverage for import without an EngineInstance and visual conversion validation/submission.

## Known issues or technical debt

- The production build still emits the existing warning for JavaScript chunks larger than 500 kB.
- The local mock models successful atomic system-binding creation but does not provide a failure injection path for `ERR_AIAPP_REQUIRED_ENGINE_BINDING_FAILED`.

## Recommended next task

Run Application Platform integration tests against a backend implementing `spec-v1.7.8`, then add page-level regression tests for system-managed bindings and ProviderCapability detail rendering.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
