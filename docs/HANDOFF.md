# Project Handoff

## Current project goal

Implement the Web surface for SSOT v1.7.12 Asset Library batch deletion and recycle-bin workflows while preserving the currently pinned `spec-v1.7.13` release.

## Completed work in this session

1. Regenerated the Asset Library client from the released SSOT contract, adding single hard-delete mode, batch delete, empty-trash operations, and response types.
2. Added a shared `AssetDeleteDialog` for single, batch, forced permanent, and empty-trash confirmation flows.
3. Added explicit soft-delete/hard-delete mode selection, the 200-item client guard, irreversible-action warnings, and per-item success/failure results with localized business errors.
4. Added a visible selected-item toolbar and real batch deletion to the main Asset Library workspace; the existing context-menu shortcut remains available.
5. Applied the same single-delete mode selection to Asset detail and Collection workspace entry points.
6. Completed the recycle-bin list with permission-gated restore, permanent delete, current-page selection, batch permanent deletion, empty trash, pagination, refresh/loading states, and partial-failure retention.
7. Added the `asset.delete` permission to the development `/me` mock so the new controls can be exercised while API requests continue to proxy to the backend.
8. Added bilingual copy, responsive styles, and focused component tests.
9. Fixed Application detail blank rendering when a run returned `artifacts: null`; the list now safely treats missing artifacts as an empty collection while Server returns the released DTO shape.

## Files added

- `web/src/components/ui/asset-delete-dialog.tsx`
- `web/src/components/ui/asset-delete-dialog.test.tsx`

## Files modified

- `web/src/pages/Assets.tsx`
- `web/src/pages/AssetCollections.tsx`
- `web/src/shared/api/generated/asset-library-client.ts`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/src/i18n/locales/en-US/asset-library.json`
- `web/src/styles/components.css`
- `web/scripts/task-center-mock.ts`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- All deletion entry points reuse one dialog and one result model; no page-specific confirmation implementation was added.
- Soft delete remains the default. Hard delete is only sent after the user explicitly enables it, while recycle-bin deletion is permanently locked to hard-delete semantics.
- Batch operations use `POST /api/v1/assets/batch-delete`; the Web does not loop over single-delete calls.
- Empty trash uses `POST /api/v1/assets/trash/empty` and is not constrained by the 200-item client batch guard.
- HTTP 200 is not treated as total success. Each response item is rendered and partial failures use an error toast while the detailed result remains in the dialog.
- Successful refreshes retain only failed selected IDs where meaningful; empty-trash results clear page selection.
- Permission hiding is driven by `asset.delete`; backend enforcement remains authoritative.

## API, schema, or configuration changes

- No SSOT or server contract was changed.
- The generated client now exposes `hard_delete` on `delete_asset`, plus `batch_delete_assets`, `empty_asset_trash`, `BatchDeleteAssetsRequest`, and `BatchDeleteAssetsResponse`.
- The development mock user now includes the already released `asset.delete` permission.

## Verification completed

- `npm run typecheck`: passed through the production build.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- Full frontend suite: 36 files, 156/156 tests passed.
- `npm run build`: passed; the existing large-chunk warning remains.
- In-app browser verification passed on `http://127.0.0.1:5173` for Asset Library selection toolbar, soft/hard batch mode, hard-delete warning, recycle-bin row actions, pagination, batch permanent-delete confirmation, and empty-trash entry.
- Mobile verification at 390x844 confirmed the dialog fits at 358px wide with no horizontal page overflow.
- Browser console contained no application errors.

## Remaining work

- Run destructive mutation E2E against a disposable database to verify soft-delete, direct hard-delete, mixed batch results, restore, and empty-trash server responses end to end.

## Known issues and risks

- Real deletion was intentionally not executed against the current shared local data during visual verification.
- Result rows for empty-trash failures outside the current page fall back to asset ID because the contract returns IDs and the page does not prefetch every deleted asset name.
- The production build retains its existing chunk-size warning.
- Untracked `docs/AGENTS.md.bk` predates this work and remains untouched.

## Recommended next task

Add disposable-database Playwright coverage for the v1.7.12 deletion matrix, including a batch with at least one strong-reference failure and successful empty-trash cleanup of the remaining items.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
