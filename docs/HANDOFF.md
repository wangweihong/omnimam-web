# Project Handoff

## Current project goal

Replace raw JSON authoring in the Application Platform “New Template” flow with a capability-driven Provider selection and parameter checklist based on the released ProviderCapability catalog.

## Completed work in this session

1. Read the repository SSOT workflow, Web UI rules, released application-platform S1/S2 contracts, and the supplied `seedance参数裁剪.html` reference.
2. Reworked “New Template” to collect the template name first, then select a human-readable capability from available ProviderCapability operations.
3. Added a dependent Provider capability dropdown that only includes available manual catalog capabilities supporting the selected capability definition.
4. Removed the raw `CapabilityDefinition ID`, `Provider Operation`, and `Template Contract` JSON inputs from the normal create flow. Provider Operation is selected automatically unless multiple matching operations exist.
5. Added a dedicated Provider capability parameter dialog with model/variant tabs, stable parameter columns, constraints/defaults, required/optional state, select-all, and per-parameter checkboxes.
6. Required Provider inputs remain selected because the current flow has no fixed-value editor. Optional parameters can be excluded.
7. Added the requested control placeholder. Every parameter shows “暂不支持 / Not supported yet”; no control mapping is implemented.
8. Generate the existing request contract as `template_contract: { fields: [...] }` from the checked parameters and keep the released `ApplicationTemplateCreateRequest` fields unchanged.
9. Added bilingual UI copy, component interaction coverage, and request-boundary coverage.
10. Verified the full desktop flow and 390×844 mobile layout in the in-app browser against the Vite mock API.

## Files added or modified

- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/ApplicationPlatform.template.test.ts`
- `web/src/components/ui/provider-capability-parameter-dialog.tsx`
- `web/src/components/ui/provider-capability-parameter-dialog.test.tsx`
- `web/src/components/ui/provider-capability-detail-panel.tsx`
- `web/src/components/ui/index.ts`
- `web/src/styles/components.css`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- ProviderCapability remains the read-only source of models, operations, variants, schemas, constraints, and defaults. No provider-specific field list is hardcoded in the UI.
- Capability options are derived from available manual catalog operations because the released API does not expose a standalone CapabilityDefinition list endpoint.
- Provider capabilities are filtered client-side by `operation.capability_definition_id`; the released list endpoint has no matching capability filter.
- Parameter exposure is shared by stable field name across operation variants, while the dialog switches variants to show the correct model-specific schema and constraints.
- Required parameters cannot be unchecked until fixed/default parameter authoring exists; allowing that now could create a non-executable template.
- The submitted template contract preserves the repository’s existing `{ fields: string[] }` convention rather than inventing a new API or schema shape.

## API, schema, or configuration changes

- No API path, OpenAPI schema, database schema, permission, error code, dependency, or runtime configuration changed.
- `POST /application-templates` still receives the released `ApplicationTemplateCreateRequest` fields.
- `capability_source_type` remains fixed to `provider_capability` in this direct-create flow.
- `template_contract` is now generated from UI state rather than parsed from user-authored JSON.

## Verification completed

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- Targeted template/provider tests: 7/7 passed.
- `npm run build`: passed; the existing large-chunk warning remains.
- Full test suite: 135/136 passed. The unrelated pre-existing `asset-media-viewer` replay-button test failed consistently and no asset viewer files were changed.
- Desktop browser flow verified: name → capability → matching Provider capability → parameter dialog → optional parameter deselection → configured count → create button enabled.
- Mobile browser verification at 390×844 confirmed the nested dialog stays inside the viewport, actions remain visible, and the wide parameter table scrolls inside the dialog without overlap.
- Browser logs contained no application errors; only existing Electron CSP and React Router future-flag warnings appeared.
- Local development server is running at `http://127.0.0.1:5174/applications/templates` with the Vite mock API.

## Remaining work

- No remaining work is required for the requested new-template flow.
- A future task may apply the same structured parameter editor to “New Template Version”, which still exposes the legacy JSON contract editor and was outside this request.

## Known issues and risks

- The Provider capability list currently requests the first 200 available entries, matching existing selector behavior. If the catalog exceeds that size, the API needs either a capability-definition filter or paginated aggregation.
- Parameter control mapping is intentionally unavailable and shown only as a placeholder.
- The production build retains the existing JavaScript chunk-size warning.
- Full-suite test `AssetMediaViewer > shows a central replay action when playback ends` is failing outside this change set.
- Untracked `docs/AGENTS.md.bk` predates this task and remains untouched.

## Recommended next task

Replace the “New Template Version” JSON editor with the same Provider capability parameter editor while preserving version-specific source selection semantics.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
