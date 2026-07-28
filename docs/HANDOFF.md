# Project Handoff

## Current project goal

Fix focused Web navigation from an ApplicationRun Artifact link while preserving the Server-side lifecycle migration boundary identified for missing Task Artifacts.

## Completed work in this session

1. Reproduced the issue in the in-app browser against `http://127.0.0.1:9990`.
2. Confirmed that the ApplicationRun detail returns embedded Artifact projection `cf74263f-eeeb-4aa9-abeb-a4d8d0c8330a` with processing status `ready`, registration status `registered`, and Asset ID `ce906276-d34d-464b-9d5f-5b10da5c11e9`.
3. Confirmed that `GET /api/v1/artifacts?page_num=0&page_size=20` returns `{"total":0,"items":[]}` and direct Artifact lookup returns the non-disclosing `150801` owner-mismatch/not-visible response.
4. Queried the local PostgreSQL data read-only:
   - `aiapp_application_runs`, `aiapp_artifacts`, `artifact_asset_registrations`, and `user_assets` all use owner `system-admin`.
   - The legacy ApplicationPlatform projection, legacy registration mapping, and registered UserAsset exist.
   - The Asset Library `artifacts` table contains zero rows globally; there are two legacy `aiapp_artifacts` projections and two legacy registrations.
5. Traced the deployed Server source at commit `0fbe30f`:
   - `ApplicationRunExecutor.Completed` writes `aiapp_artifacts`.
   - `workerAssetRegistrar` calls the legacy platform registration service.
   - `assetV1Store.RegisterArtifact` directly creates `user_assets` and `artifact_asset_registrations`.
   - This path never creates the Asset Library lifecycle `artifacts` record queried by the Task Artifacts API.
6. Verified the expected SSOT boundary: Asset Library is the sole Artifact fact source; ApplicationPlatform may only retain ApplicationRun-to-Artifact reference projections. The coordinated release also gates production cutover on backfill, event-source switching, projection rebuild, consumer verification, and legacy-path retirement.
7. Updated `ArtifactsPage` to interpret the existing `?keyword=<artifact_id>` internal link as an exact Artifact lookup:
   - focused navigation calls the released `GET /api/v1/artifacts/{artifact_id}` endpoint;
   - the paged list query is disabled while a focused Artifact ID is present;
   - list-only filters are hidden and refresh targets the active exact lookup;
   - ordinary Task Artifacts navigation retains the existing paged list behavior.
8. Added focused Vitest coverage for exact-link and ordinary-list navigation.

## Files modified

- `docs/HANDOFF.md`
- `web/src/pages/Assets.tsx`
- `web/src/pages/Assets.test.tsx`
- `web/tsconfig.tsbuildinfo`

## Key architectural and design decisions

- The root cause is a Server-side incomplete legacy-to-lifecycle Artifact migration, not a Web default filter and not an actual owner mismatch.
- The `150801` response must be interpreted as the API's non-disclosing not-found/not-visible mapping. The database shows the current user and all legacy records share owner `system-admin`.
- The fix belongs in `omnimam-server`: successful ApplicationRun output delivery must create and complete an Asset Library lifecycle Artifact first, while ApplicationPlatform consumes or rebuilds only its reference projection.
- Existing data requires an explicit backfill/reconciliation plan; adding a Web fallback that reads `aiapp_artifacts` would violate the released domain boundary.
- The focused Web link uses the existing exact Artifact endpoint instead of inventing an unsupported list `keyword` query parameter.
- A focused query changes only navigation/presentation; it does not conceal or repair missing lifecycle Artifact rows.

## API, schema, or configuration changes

- No API, schema, SSOT, or configuration changes.
- The Web consumes the already released exact Artifact endpoint.

## Verification completed

- Browser: the run detail shows the projected Artifact while Task Artifacts shows zero items.
- HTTP: ApplicationRun detail is `200`; Artifact list is `200` with zero items; Artifact-by-ID is not visible through the lifecycle API.
- PostgreSQL: owner consistency and split legacy/lifecycle storage were confirmed without mutations.
- Source inspection: the deployed image tag and Server worktree both resolve to commit `0fbe30f`, matching the traced legacy registration path.
- `npm test -- --run src/pages/Assets.test.tsx`: 2/2 tests passed, covering exact Artifact lookup and the unchanged paged-list path.
- `npm run build`: passed; the existing large-chunk warning remains.

## Remaining work

1. In `omnimam-server`, replace the ApplicationRun executor's legacy direct registration path with the released Asset Library Artifact lifecycle:
   - idempotently create the Artifact using the stable producer/output identity;
   - deliver controlled content and complete processing;
   - register only a `ready` Artifact according to `save_policy`;
   - project Artifact resource versions back to ApplicationRun.
2. Backfill existing `aiapp_artifacts` and `artifact_asset_registrations` into lifecycle `artifacts`, Blob/AssetVersion/original Representation facts as applicable, then rebuild ApplicationPlatform reference projections.
3. Switch lifecycle events to Asset Library and retire the legacy `AssetsV1.RegisterArtifact` path after compatibility verification.
4. Add integration coverage proving one ApplicationRun output appears consistently in ApplicationRun detail, Task Artifacts, Asset detail, Task Center references, and SSE updates.
5. Preserve the previously outstanding disposable-database deletion E2E matrix for Asset Library soft delete, hard delete, mixed batch results, restore, and empty trash.

## Known issues and risks

- Existing registered output rows can appear in ApplicationRun and Asset Library's material list while remaining absent from Task Artifacts because the lifecycle Artifact fact was never created.
- The legacy registered UserAsset observed for this run has no current AssetVersion projection, which is another symptom of bypassing the released Artifact/AssetVersion/Representation lifecycle.
- A direct database insert is unsafe: it would omit controlled-content, Blob, processing, outbox, versioning, and idempotency invariants.
- The focused Web lookup still returns the lifecycle API's non-disclosing not-found/not-visible error until the Server creates or backfills the corresponding lifecycle Artifact.
- Untracked `docs/AGENTS.md.bk` predates this session and remains intentionally uncommitted.

## Recommended next task

Implement the Server-side Artifact lifecycle cutover and backfill in `omnimam-server`, then verify the target run through the now-supported focused Web navigation.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
