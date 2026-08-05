# Handoff

## Current Goal And Status

- Goal: fix protected asset media rendering for uploaded video detail preview, list thumbnails, and image thumbnail hover preview on `http://127.0.0.1:9990`.
- Status: implemented, tested, built, and deployed as `frontend:codex-media-auth`. Deployed list media is verified; exact pointer-hover visual verification remains a manual spot-check because the in-app browser pointer backend did not produce `:hover` events.

## Work Completed In This Session

- Read the mandatory SSOT workflow, Web implementation rules, released Asset preview/content contract, and browser-control instructions.
- Confirmed the SSOT pin is valid: commit `bb3a0e8ff182c740f8d08e46613a6876a8e2aa86`, tag `spec-v1.17.0`.
- Reproduced and isolated the failure for:
  - Asset ID: `bd649b55-b5ed-42b6-8bc5-ed46d5896d49`
  - AssetVersion ID: `3c2a422a-8bb5-497a-b4f1-6c97155e6c60`
  - Original Representation ID: `cc18276c-e4c3-4304-bdf6-bbf4a222d2a3`
  - Thumbnail Representation ID: `6b96a295-a4c8-4a4f-a103-c91dcaf5b6de`
- Verified both Representations are `ready`.
- Verified original metadata: MP4, `video/mp4`, 960x544, 10.04 seconds, 5,171,542 bytes.
- Verified thumbnail metadata: PNG, 320x181, 84,925 bytes.
- Confirmed the API access URL points to the protected `/api/v1/asset-representations/{id}/content?disposition=inline` endpoint.
- Confirmed API-client access succeeds with Authorization, while the native `<video>` request is `401` without Authorization and remains at `readyState=0`; unauthenticated direct content access also returns `401`.
- Identified the same protected-URL issue in thumbnail rendering through `useAssetMediaUrl`.
- Identified a supporting API client bug: `requestBlob` and `requestText` do not add the Bearer token handled by `request`.
- Updated `ApiClient.requestBlob` and `ApiClient.requestText` to attach the stored Bearer token unless the caller already supplied Authorization.
- Added `useAssetRepresentationContentUrl`, which loads protected representation content through `read_asset_representation_content`, creates a Blob object URL, and revokes it when data changes or the consumer unmounts.
- Updated asset list thumbnails, the full detail preview, and the existing asset viewer/editor media source to use authenticated Blob object URLs.
- Kept attachment downloads on the existing access-URL flow; backend authorization and released contracts are unchanged.
- Added focused coverage for Blob/text Authorization, object URL cleanup, and protected thumbnail loading.
- Updated `AssetHoverPreview` to load protected representation content through `read_asset_representation_content` instead of assigning an access URL to native media requests.
- Static image hover previews now use a revocable Blob object URL; GIF and video frame extraction consume the authenticated Blob directly while retaining frame caching and cancellation.
- Updated hover preview tests to cover Blob loading, thumbnail-to-preview switching, and object URL cleanup.

## Current In-Progress Work

- No implementation work is in progress.
- Manual spot-check: hover the first image card on `/assets/library` and confirm the floating preview renders the image without a broken-image state.

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`.
- Modified: `web/src/shared/api/client.ts`.
- Added: `web/src/shared/api/client.test.ts`.
- Added: `web/src/components/ui/asset-representation-content.ts`.
- Added: `web/src/components/ui/asset-representation-content.test.tsx`.
- Modified: `web/src/components/ui/asset-browser.tsx`.
- Modified: `web/src/pages/Assets.tsx`.
- Modified: `web/src/components/ui/asset-viewer.tsx`.
- Modified: `web/src/components/ui/asset-viewer.test.tsx`.
- Modified: `web/src/components/ui/asset-hover-preview.tsx`.
- Modified: `web/src/components/ui/asset-hover-preview.test.tsx`.
- Existing unrelated/generated files left untouched: `web/tsconfig.tsbuildinfo`, `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Key Architectural Or Design Decisions

- Product behavior and representation contracts will follow the pinned released Asset S1/S2.
- The fix will remain limited to the asset detail preview/thumbnail path and will not introduce private API fields, states, or fallback contracts.

## API, Schema, Dependency, Or Configuration Changes

- No released API/schema/dependency/configuration changes.
- Web API transport behavior now attaches the existing access token to Blob/text requests consistently with JSON requests.

## Verification Performed And Remaining Checks

- Passed: upload blob availability, persisted size/SHA256, AssetVersion readiness, and both Representation generation checks.
- Passed: representation metadata and browser/network root-cause diagnosis.
- Passed: `npm test -- src/shared/api/client.test.ts src/components/ui/asset-representation-content.test.tsx src/components/ui/asset-browser.test.ts src/components/ui/asset-viewer.test.tsx src/components/ui/asset-media-viewer.test.tsx src/pages/Assets.test.tsx`, 27/27.
- Passed: `npm test -- src/components/ui/asset-hover-preview.test.tsx src/components/ui/asset-representation-content.test.tsx src/components/ui/asset-browser.component.test.tsx`, 26/26.
- Passed: `npm run typecheck`.
- Passed: target `git diff --check`.
- Passed in Docker production build: Web lint, style governance/audit, production build, and list/table contract check.
- Deployed: rebuilt `frontend:codex-media-auth` and recreated only `omnimam-frontend`; container is running from image `sha256:b83149ac11248b04f84c47611be027d126cc6f42b55a13d4a3207deb6eecce79`.
- Browser verified after reload: `/assets/library` loads as admin, the image thumbnail is a complete `blob:` image with natural size 320x180, video thumbnails render, and no browser console errors were captured.
- Verification limitation: in-app browser pointer movement did not produce CSS/DOM `:hover`, so the floating panel itself could not be visually captured after deployment. Component tests cover hover opening and authenticated Blob preview switching.

## Outstanding Tasks

- Manual browser spot-check of the deployed image floating preview.

## Known Issues And Risks

- A fresh database may lack a writable local StorageBackend; the current deployment already has one configured.
- Native `<img>`, `<video>`, and `<audio>` requests cannot attach the API client's Bearer token; protected representation URLs must not be assigned directly to those elements.
- Do not weaken backend authorization or append bearer tokens to URLs.
- Exact deployed floating-panel geometry/visual appearance was not observed because automated pointer movement did not trigger hover; no related test, type, build, or console failure remains.
- Existing unrelated working-tree changes must not be reverted.

## Exact Recommended Next Step

Hover the first image card on `/assets/library` and confirm the floating preview renders a complete image without a broken-image state; if it does, no further code change is required.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
