# Project Handoff

## Current project goal

Keep asset-library browsing metadata-dense and easy to scan across small-icon and list views, using the released media metadata fields without extending the API contract.

## Completed in this session

1. Preserved small-icon metadata: images show dimensions and videos show dimensions plus `HH:MM:SS` duration.
2. Added conditional, non-sortable list columns when a single media type is selected:
   - Image: `Dimensions` and localized whole megapixels (`width × height / 1,000,000`, rounded to the nearest integer), shown as `百万像素` in Chinese and `mp` in English.
   - Video: `Dimensions` and `Duration` in `HH:MM:SS`.
3. Kept the original list columns for all-assets and other media-type filters.
4. Added Chinese and English labels and responsive horizontal table width for the expanded column set.
5. Added component coverage for image columns, video columns, values, and conditional-column absence.
6. Verified both image and video list layouts in the local browser with representative asset records.

## Files added or modified

- `docs/HANDOFF.md`
- `web/src/components/ui/asset-browser.tsx`
- `web/src/components/ui/asset-browser.component.test.tsx`
- `web/src/i18n/locales/en-US/asset-library.json`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/src/pages/Assets.tsx`
- `web/src/styles/components.css`
- `web/tsconfig.tsbuildinfo` may be refreshed by TypeScript verification.

## Key architectural and design decisions

- `Assets` passes the active media-type filter into the shared `AssetBrowser`; the browser does not infer filter state from returned rows.
- Conditional metadata columns only appear in list mode for explicit `image` or `video` filters, keeping the general table compact.
- Megapixels are calculated for display from released `width` and `height` fields, rounded to the nearest integer, and presented as `百万像素` / `mp`.
- Duration display floors fractional seconds and preserves hours beyond two digits. Missing metadata displays `-`.
- The new metadata headers are intentionally static and non-sortable because the released list API does not support these sort fields.

## API, schema, and configuration changes

- No API, schema, permission, error code, business state, dependency, or runtime configuration changes.
- The implementation consumes existing optional `UserAsset.width`, `height`, and `duration_seconds` fields.

## Verification results

- Targeted AssetBrowser Vitest run: passed, 1 file and 10 tests.
- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- Browser verification passed for image and video conditional columns with real local records.
- `git diff --check`: passed before the handoff update.

## Outstanding tasks

1. Add server-side sorting only after the asset-library SSOT defines and releases the required sort fields and missing-value semantics.

## Known issues and risks

- Older or incompletely processed records without dimensions or duration intentionally display `-`.
- Pixel count is a frontend display calculation, not a new persisted or API field.

## Recommended next task

If metadata sorting is still required, define pixel/dimension and duration sorting semantics in the asset-library SSOT, release the contract, then update the backend and generated Web client before adding sortable headers.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
