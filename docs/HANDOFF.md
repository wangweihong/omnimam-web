# Handoff

## Current Goal And Status

- Goal: keep the SSOT pin at `spec-v1.17.2` and explicitly verify and implement every Web impact released in `spec-v1.17.1`.
- Status: complete; both the `spec-v1.17.1` and `spec-v1.17.2` Web impacts are implemented and verified at the current `spec-v1.17.2` pin.

## Work Completed In This Session

- Read `skills/ssot-product-workflow/SKILL.md` and `web/AGENTS.md` as required for Web feature work.
- Inspected the existing handoff and working tree.
- Confirmed unrelated existing changes must be preserved: `web/tsconfig.tsbuildinfo` and `docs/real-user-test-appstudio-agent-2026-08-05.md`.
- Fetched the explicit `spec-v1.17.2` tag without tracking the SSOT main branch.
- Updated `ssot` to commit `5990e6054ec8b79a342ef6e979b6522b855378aa` (`spec-v1.17.2`).
- Updated `SSOT_VERSION` to the same commit/tag and recorded the `spec-v1.17.1` and `spec-v1.17.2` release notes.
- Regenerated the Infrastructure, App Studio, and Asset Library TypeScript clients from the released contracts.
- Added localized `studio_build` Artifact producer labels.
- Updated App Studio build lists and release selection to use the required `StudioBuild.name` as the primary identifier.
- Added focused App Studio and Asset Library regression coverage for the new fields and producer type.
- Explicitly audited the complete `spec-v1.17.1` implementation gate across Agent, App Studio, and Asset Library.
- Regenerated the Agent client and confirmed it is byte-identical, matching the release statement that Agent S1/S2 gained a formal gate without contract changes.
- Removed the internal StudioBuild ID subtitle from the build list and added direct coverage that the Release selector displays `StudioBuild.name`, not the artifact digest or ID.

## Current In-Progress Work

- None.

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`.
- Modified: `SSOT_VERSION`.
- Updated submodule pointer: `ssot` to `spec-v1.17.2` (`5990e6054ec8b79a342ef6e979b6522b855378aa`).
- Modified: `web/src/shared/api/generated/infrastructure-client.ts`.
- Modified: `web/src/shared/api/generated/appstudio-client.ts`.
- Modified: `web/src/shared/api/generated/asset-library-client.ts`.
- Modified: `web/src/components/ui/studio-domains.tsx`.
- Modified: `web/src/components/ui/studio-domains.test.tsx`.
- Modified: `web/src/pages/Assets.test.tsx`.
- Modified: `web/src/i18n/locales/en-US/asset-library.json`.
- Modified: `web/src/i18n/locales/zh-CN/asset-library.json`.
- Regenerated with no diff: `web/src/shared/api/generated/agent-client.ts`.
- Existing unrelated changes preserved: `web/tsconfig.tsbuildinfo`, `docs/real-user-test-appstudio-agent-2026-08-05.md`.

## Key Architectural Or Design Decisions

- Product behavior and contracts will follow only released `spec-v1.17.2` S1/S2 content.
- Repository reading and implementation will remain limited to the release entry, its direct references, the affected Web module, and directly related tests.
- Internal Infrastructure `base_url`, content reference, resolve, content-read, and attach contracts are not exposed through new Web UI because the released specification does not require a user-facing workflow for them.
- Agent Workspace creation/binding and `CreateCodingAgentForStudio` remain backend/internal semantics; public Web forms do not expose Workspace type, ID, or binding state.
- Asset Library consumes the backend-provided nullable producer summary and does not call App Studio per Artifact, preserving the released no-N+1 boundary.

## API, Schema, Dependency, Or Configuration Changes

- SSOT configuration now pins `spec-v1.17.2`.
- Generated clients include Infrastructure endpoint/content contracts, required App Studio build `owner_user_id` and `name` fields plus batch summaries, and Asset Library `studio_build` producer support.
- No dependency changes were made.

## Verification Performed And Remaining Checks

- Confirmed `ssot` HEAD is `5990e6054ec8b79a342ef6e979b6522b855378aa` and exact tag `spec-v1.17.2`.
- Passed `npm test -- src/pages/Assets.test.tsx src/components/ui/studio-domains.test.tsx src/components/ui/infrastructure-overview.test.tsx`: 3 files, 13 tests.
- Passed `npm run typecheck`.
- Re-ran `generate:infrastructure-client`, `generate:appstudio-client`, and `generate:asset-library-client`; repeated generation produced identical file hashes.
- Re-ran `generate:agent-client`; it produced an identical file and no Git diff.
- After the explicit `spec-v1.17.1` audit, passed `npm test -- src/pages/Assets.test.tsx src/components/ui/studio-domains.test.tsx`: 2 files, 10 tests.
- Re-ran `npm run typecheck` after the final App Studio list and selector changes; it passed.
- Passed `git diff --check` for all task files.
- No remaining required checks.

## Outstanding Tasks

- None for this task.

## Known Issues And Risks

- Existing unrelated working-tree changes must not be reverted.
- The new internal Infrastructure endpoint resolution and RuntimeOutput content/attach contracts are generated but intentionally have no new Web workflow; the released specification does not define one.

## Exact Recommended Next Step

Push or review the commit containing the combined `spec-v1.17.1`/`spec-v1.17.2` implementation and the preserved real-user test artifacts.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
