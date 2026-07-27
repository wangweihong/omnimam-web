# Project Handoff

## Current project goal

Keep Application and Application Engine list-to-detail flows buildable and non-blank, with the Engine detail directly pairing Engine facts and its bound Provider Capability details.

## Completed work in this session

1. Read the required SSOT product workflow and Web implementation rules.
2. Reproduced `make compose`; the Docker build failed because `App.tsx` imported and routed `ApplicationEngineDetail`, but `ApplicationPlatform.tsx` did not export that component.
3. Preserved the in-progress standalone engine-detail design and completed the missing page instead of removing its route.
4. Added engine-detail loading and presentation for identity, health, endpoint, enabled state, timestamps, region, concurrency, and timeout settings.
5. Moved engine capability binding management into the standalone detail page, including refresh, create, edit, delete confirmation, permission fallback, and request error handling.
6. Connected binding-row mouse and keyboard selection to the shared `ProviderCapabilityDetailPanel`, loading the selected released Provider Capability through the generated client.
7. Kept engine-list rows navigating to `/applications/engines/:engineId`; successful create-and-bind now also opens the created engine detail.
8. Built and started the frontend image successfully with `make compose`, then verified the container and HTTP endpoint.
9. Fixed the Application list detail behavior:
   - Added `/applications/apps/:applicationId`.
   - Changed row activation from appending an off-screen same-page panel to navigating to the standalone detail page.
   - Added keyboard activation for Application rows.
   - Loads the Application and its versions by route ID and keeps edit, publish-version, and run dialogs on the detail page.
10. Diagnosed the actual blank-screen crash in browser as React error #185: unstable `PageHeader.actions` elements repeatedly updated `WorkspaceHeaderContext`. Memoized actions for Application, Application Run, and Engine detail pages to stop the update loop.
11. Reworked the standalone Engine detail to the requested two-column layout:
   - Left: Engine ID, type, endpoint, authentication type, enabled/health state, region, concurrency, request/task timeouts, health-check time, timestamps, and failure summary.
   - Right: automatically loads the preferred bound Provider Capability and directly reuses `ProviderCapabilityDetailPanel`, the same component used by the right side of `/applications/provider-capabilities/:id`.
   - Removed the intermediate binding-management table and click-to-preview step from the Engine detail.
   - Multiple bindings use a compact selector; a single binding renders without additional selection UI.
   - Preferred binding order is enabled + available, then enabled, then the first returned binding.

## Files modified

- `web/src/App.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- `/applications/engines` remains the management list; `/applications/engines/:engineId` owns engine metadata, bindings, and selected capability details.
- `/applications/apps` remains the Application management list; `/applications/apps/:applicationId` owns Application metadata, versions, and actions.
- The missing export was treated as an incomplete same-worktree feature because the route, permissions, generated API import, and bilingual detail copy were already present.
- Provider Capability presentation continues to reuse `ProviderCapabilityDetailPanel`; no duplicate schema/model rendering was introduced.
- Engine detail uses the same `provider-capability-detail-layout` and right-side panel implementation as Provider Capability detail; desktop stays side-by-side and narrow screens stack without horizontal overflow.
- Binding rows are keyboard accessible and management buttons stop row-click propagation.
- Backend permissions remain authoritative: binding operations are only loaded/exposed with `aiapp.engine_binding.manage`, and Provider Capability details require `aiapp.provider_capability.read`.

## API, schema, or configuration changes

- No OpenAPI, API path, request/response field, schema, permission code, error code, business state, dependency, Docker Compose configuration, or runtime configuration changes.
- The fix uses existing generated operations: `get_engine_instance`, `list_engine_capability_bindings`, binding CRUD, and `get_provider_capability`.

## Verification completed

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed.
- `make compose`: passed; image `frontend:0914f7d` built and `omnimam-frontend` started.
- `docker compose -f deployments/docker-compose.yaml ps`: frontend is running on port 9990.
- `curl http://127.0.0.1:9990/`: HTTP 200.
- `git diff --check`: passed.
- Browser QA confirmed `/applications/apps/missing-application` renders a stable page-level `ERR_AIAPP_APPLICATION_NOT_FOUND` state instead of a blank screen.
- Browser console inspection confirmed the rebuilt bundle has no React #185 errors on that route.
- Browser QA against Engine `055f61b3-9fbb-4cd1-a4b8-26bfce0cbf41` confirmed:
  - The left column renders concurrency `1`, request timeout `60s`, task timeout `3600s`, and the remaining Engine facts.
  - The right column automatically renders bound `comfyui-workflow-runtime` through `ProviderCapabilityDetailPanel`.
  - Desktop measured approximately 227px / 890px for left/right content at a 1280px viewport.
  - A 390px mobile viewport stacks both columns, has no horizontal overflow, and emits no console errors.

## Remaining work

- Browser-QA the standalone engine detail page with accounts that have: all three relevant permissions, binding management without Provider Capability read, and engine read without binding management.
- Browser-QA the Application detail happy path once the backend contains at least one Application.
- Exercise binding create/edit/delete and selected-capability rendering against a controlled real backend.

## Known issues and risks

- Docker Compose reports existing backend containers as orphans because this repository's frontend-only Compose file shares the `deployments` project name. They were intentionally preserved; `make compose` still succeeds.
- The production build retains the existing large JavaScript chunk warning.
- The previously recorded unrelated `AssetMediaViewer > shows a central replay action when playback ends` JSDOM failure was not re-run or changed in this session.

## Recommended next task

Seed or create an Application, run browser QA for `/applications/apps/:applicationId`, then add focused route coverage for Application and Engine detail pages.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
