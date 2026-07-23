# Project Handoff

## Current project goal

Keep the OmniMAM Web frontend aligned with released SSOT. This session implements the `spec-v1.7.4` Asset Library storage inspection contract in the asset complete-details view while preserving existing uncommitted Task Center and upload-proxy work.

## Completed in this session

1. Read the required SSOT workflow, Web rules, and OmniMAM design-system guidance.
2. Updated the `ssot` submodule and `SSOT_VERSION` to `spec-v1.7.4` (`7fb6edf8ef69886eabe7e206379a7fe1858500ee`).
3. Regenerated the Asset Library client with administrator-only Blob and StorageBackend operations.
4. Added a permission-driven representation row expansion in the asset detail Processing tab. It loads representation detail, then Blob detail, then StorageBackend detail on demand.
5. Kept physical fields (`object_key`, `root`, and `config`) behind `asset.storage.read`; users without representation/storage permissions receive no inspection action and no sensitive fields.
6. Added bilingual storage-chain labels, responsive detail styling, and component tests for hidden inspection, non-admin representation-only access, and the full administrator chain.
7. Exported the new UI component through `src/components/ui/index.ts` and wired `asset.storage.read` from `/api/v1/me` permissions in `App.tsx`.

## Files added or modified for this task

- `SSOT_VERSION`
- `ssot` submodule pointer
- `web/src/shared/api/generated/asset-library-client.ts`
- `web/src/pages/Assets.tsx`
- `web/src/App.tsx`
- `web/src/components/ui/asset-storage-details.tsx`
- `web/src/components/ui/asset-storage-details.test.tsx`
- `web/src/components/ui/index.ts`
- `web/src/styles/components.css`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/src/i18n/locales/en-US/asset-library.json`

Other modified files in the worktree belong to the earlier Task Center localization, upload proxy, and related frontend work; they were preserved and not reverted.

## Key architectural and design decisions

- Storage inspection is local and on demand: expanding a representation row avoids loading every Blob/backend for the page and keeps slow or restricted storage calls from blocking the asset detail view.
- The chain follows the released contract: `AssetRepresentation` → `Blob` → `StorageBackend`. The representation endpoint is refreshed before the Blob request when the caller has representation permission.
- Sensitive physical location and backend configuration are never rendered for non-admin users. No new API fields, permissions, error codes, or business states were invented.
- The UI uses the existing table, icon-button tooltip, status badge, spacing tokens, and responsive detail conventions.

## API, schema, and configuration changes

- SSOT is pinned to released `spec-v1.7.4` for `asset-library`.
- Generated client now includes `get_asset_blob`, `list_storage_backends`, `get_storage_backend`, and the related Blob/StorageBackend types.
- No server schema, runtime configuration, or dependency changes were made.

## Verification results

- `npm run typecheck`: passed.
- `npm test`: passed, 16 files and 60 tests.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed. Existing Vite large-chunk warnings remain.

## Outstanding tasks

1. Review and commit the combined worktree changes, separating this storage-detail work from the pre-existing Task Center/upload changes as appropriate.
2. Add browser-level acceptance coverage against an authenticated admin response if the backend environment exposes Blob and StorageBackend fixtures.
3. Consider a dedicated admin storage inspection page only if a future product request requires listing or managing backends outside asset details; this session intentionally implements the requested complete-detail chain only.

## Known issues and risks

- The implementation is uncommitted and shares a dirty worktree with earlier changes.
- Storage detail requests depend on backend support for the released `asset.storage.read` permission and the v1.7.4 response shapes; without those, the inline retry state is shown.
- Production output still contains pre-existing chunks larger than Vite's warning threshold.

## Recommended next task

Run the authenticated admin asset-detail browser flow against the v1.7.4 backend, verify the representation → Blob → StorageBackend chain and permission hiding, then stage/commit the scoped changes.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
