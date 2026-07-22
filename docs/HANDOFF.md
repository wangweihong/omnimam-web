# Project Handoff

## Current project goal

Deliver the OmniMAM asset browser and media viewer core loop against released SSOT `spec-v1.7.2`, without inventing server contracts for advanced preview or editing capabilities.

## Completed in this session

1. Replaced the paginated asset-library page with a full-width, three-mode asset workspace using one keyword/semantic search input, URL-backed filters, sorting, and a `96-480px` density slider.
2. Adapted the released `page_num/page_size` API to React Query Infinite Query and TanStack Virtual row virtualization, with bottom prefetch, retained pages, local retry, and visible-row media URL loading.
3. Added Zustand state for view preference, density, selection, keyboard focus, scroll snapshots, and viewer information-panel state.
4. Added keyboard and pointer selection behavior, range selection, focus navigation, hover image/video preview, abnormal preview badges, batch labeling, and batch collection membership.
5. Replaced the standalone detail route with a shareable viewer at `/assets/library/:assetId`, preserving the mounted browser and its search/filter context.
6. Added image zoom/pan, native video/audio playback, document/text/3D fallbacks, contextual previous/next navigation, a virtual filmstrip, resizable desktop metadata, and a mobile information drawer.
7. Migrated the complete former asset detail experience into viewer full-detail mode, preserving metadata edit, upload new version, version switching, lineage, usages, technical data, processing records, and deletion.
8. Added localized workspace strings, responsive styling, focused unit tests, and formal design documentation.
9. Disabled delta-weighted smooth wheel zoom and reduced the fixed image zoom step from `0.15` to `0.04`, preventing high-delta mouse wheels from jumping directly to a large scale.
10. Moved the asset-size slider into a compact `36px` fixed workspace footer, aligned the control group to the far right, and kept decrement/increment controls plus the current pixel value; the asset viewport scrolls independently above it.
11. Tightened the decrement/slider/increment spacing to `2px`, while retaining a small separator before the pixel value.
12. Replaced the sort selector with fixed compact bordered column controls using dual-arrow descending/ascending/default cycles, retained a compact header in grid modes, and replaced the three view buttons with one cyclic view-mode button.
13. Renamed the sortable asset identity column header from “素材” to “名称” without changing other asset terminology.
14. Moved the loaded/total result count from the end of the virtual scroller to the left side of the fixed footer; the right side remains dedicated to density controls.
15. Moved the cyclic view-mode button and refresh action onto the media-type row and removed the redundant top result count and secondary operation toolbar.
16. Reworked list columns to selection, sequence, name, media type, media format, capacity, source, and updated time; removed dimensions/duration, media-type copy from the name cell, and the permanent actions column.
17. Unified list-header and virtual-row horizontal tracks, centered the selection cells, and corrected the shared checkbox component so its check/minus glyph is exactly centered.
18. Added a dedicated media-format header column backed by the released `format` field, showing values such as `mp4`, `png`, and `jpeg` in list rows without adding a new sort contract.
19. Replaced the grid-specific compact header with the same complete column header used by list mode, so list/small/large mode changes no longer shift header structure; per explicit product direction, selection is now the first column and sequence is second.
20. Redesigned small mode as compact horizontal media rows with a square thumbnail plus always-visible name, capacity, and updated time; large mode now keeps the asset name in a bottom image overlay with single-line ellipsis for long filenames.
21. Replaced permanent row and batch controls with contextual menus: single click only selects, double click opens the viewer, right click opens item or multi-selection actions, Shift-click extends selection, and small/large modes support blue drag-marquee selection without card checkboxes. Loaded and selected counts now share the fixed footer.
22. Consolidated the implemented list/small/large presentation, fixed header, tri-state sorting, density, blue selection, marquee, contextual operations, and viewer-opening behavior into the standalone `docs/asset-browser-presentation-spec.md`; the overall redesign document links to it.
23. Replaced the incomplete hard-coded media-type filter subset with all released `MediaType` values: image, video, audio, text, document, 3D model, prompt, prompt template, PDF, and other; the redundant all-types button is omitted.
24. Replaced the neutral media-type selection state with a stable blue border/background/text treatment and `aria-pressed`, while reserving border space on inactive buttons to prevent layout shifts.
25. Made media-type filters toggleable: selecting an inactive type applies it, and clicking the active type again clears `media_type` and returns to all assets.
26. Added a browser-whitespace context menu with an upload entry. It opens the existing `AssetUploadQueue` file picker through a shared imperative handle, preserving one upload queue/progress state and respecting upload permission.
27. Made the top upload entry permanently visible. It remains enabled only with released `asset.upload` permission; otherwise it is disabled with a localized permission explanation, matching the whitespace context menu.

## Files modified

- Added asset workspace state, virtual browser, viewer, collection selector, slider, and focused tests under `web/src/components/ui`.
- Modified `web/src/pages/Assets.tsx`, `web/src/App.tsx`, asset-library locale catalogs, shared component styles, package manifests, and UI exports.
- Added `docs/asset-workspace-frontend-redesign.md`, `docs/asset-browser-presentation-spec.md`, and refreshed this handoff.

## Key architectural decisions

- The asset browser remains mounted while the viewer route changes, so closing the viewer restores loaded pages, selection, focus, and scroll position.
- URL parameters are the shareable query/view contract; Zustand is limited to local interaction state and preferences.
- Page-number pagination is isolated behind Infinite Query until SSOT releases a cursor contract.
- Media access uses released AssetRepresentation APIs and never renders original large content in the browser grid.
- Direct viewer links display the requested asset but disable contextual navigation unless opened from a live browser result.
- The former detail page is reused as an internal viewer mode rather than maintained as a separate visual system.

## API, schema, dependency, and configuration changes

- No SSOT, OpenAPI, generated client, schema, error-code, permission-code, or business-state changes.
- Added `@tanstack/react-virtual`, `zustand`, and `react-zoom-pan-pinch`.
- Existing `react-resizable-panels` provides the desktop viewer split.

## Verification results

- `npm run typecheck`: passed.
- Focused Vitest run: 3 files and 10 tests passed.
- Full Vitest suite: 12 files and 38 tests passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed; the existing main-bundle and ELK Worker size warnings remain.
- In-app browser acceptance passed at `1440x900`, `1024x768`, and `390x844`: no horizontal overflow; mobile workspace and viewer stay inside the remaining viewport; the metadata drawer is viewer-scoped.
- Real local data verified default small-grid rendering, list mode and URL state, image viewer, contextual filmstrip, mobile layout, and full-detail migration.
- A final browser reload produced no application console errors.
- Image-wheel verification confirmed one `deltaY=-120` gesture now changes scale from `1.00` to `1.04` instead of jumping to a high multiplier.
- List browser measurement confirmed header and row checkbox X coordinates are identical, the checked glyph center delta is `0px, 0px`, the redundant top count is absent, and the page has no horizontal overflow at `1440x900`.
- Media-format browser verification confirmed the new column renders real local values (`mp4`, `png`, `jpeg`), preserves header/row checkbox alignment, and introduces no page-level overflow at `1440x900`.
- Cross-mode browser measurement confirmed list/small/large headers have identical class, dimensions, labels, and column X coordinates; all three remain free of page-level overflow at `1440x900`.
- Small/large card verification passed at `1440x900` and `390x844` with no page overflow or card overlap; large-name overlays span the complete preview width, remain fixed to its bottom edge, and long real filenames report overflow for CSS ellipsis.
- Pointer acceptance verified single click creates one blue selection without a popup, right click opens the item menu, double click navigates to the viewer, Shift-click selects a range, grid cards contain no checkboxes, and drag marquee selects intersecting cards while showing a `2px #2563eb` frame and synchronized footer count.
- Media-type filter verification confirmed all 10 released values are visible, PDF selection writes `media_type=pdf`, desktop has no overflow, and the complete type row remains horizontally scrollable without page overflow at `390x844`.
- Type-toggle verification confirmed the all-types button is absent, clicking an active type removes `media_type` and leaves zero active/pressed buttons, and selecting another type writes its enum value without page overflow.
- Upload-entry verification confirmed the top toolbar always renders “上传文件”, the whitespace context menu renders the same action, both share upload permission state, and missing `asset.upload` permission produces disabled entries with the localized explanation.

## Remaining work

1. Add server contracts before implementing cursor pagination, video storyboards, waveform data, interactive 3D, favorite, canvas/application handoff, or bulk archive/delete.
2. Add image continuous-reading mode as a separate follow-up feature.

## Known issues and risks

- The production main bundle remains large; route-level splitting should be evaluated separately.
- Page-number pagination can shift under concurrent server writes; true stable cursors require a released SSOT contract.
- Browser-native video/audio controls are intentionally used until media-specific libraries and related product behavior are scheduled.
- Existing Electron CSP and React Router future-flag warnings remain unrelated to this change.

## Recommended next task

Publish the next Asset Library SSOT contract for cursor pagination and advanced media preview data, then replace the compatibility pagination adapter without changing the workspace interface.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
