# Project Handoff

## Current project goal

Keep the Asset Library viewer refactor deployable and visually consistent against `/home/wwhvw/桌面/可视化面板1/素材详情页设计.html`, preserving all released `spec-v1.7.9` asset types, contracts, permissions, and complete-detail capabilities. The latest goal was to add filmstrip-local wheel navigation and playable-media markers.

## Completed work in this session

1. Rebuilt the viewer as a compact asset workspace with a dark media stage, hover/focus previous-next navigation, virtualized filmstrip, and collapsible/resizable metadata panel with a mobile drawer.
2. Added media-specific preview behavior:
   - Replaced Vidstack with `video.js` 8.23.9 (Apache-2.0). Video.js now owns play/pause, live progress, draggable seek, mute, vertical volume, fullscreen, picture-in-picture, and media-state behavior.
   - Made the video timeline permanently legible and changed its playhead from a circle to a narrow rectangular marker.
   - Frame viewer, keyframes, frame stepping, and frame capture remain disabled icon-only actions; hover/focus shows only each action name.
   - Video.js uses exactly one non-inline `VolumePanel`, providing vertical volume dragging and mute/unmute without duplicated controls. Asset navigation remains left/right, and video-focused arrow keys are excluded from asset switching.
   - The flexible progress control is no longer covered by the edit entry; the video edit entry is grouped with the lower video tools as an icon-only action.
   - The volume panel is ordered after progress on the right side of the control bar.
   - The time display is explicit current time / total duration; Video.js negative remaining-time output is not rendered.
   - Video access URLs are passed as typed Video.js sources using the selected Representation MIME type (with asset-format fallback), so extensionless signed URLs are classified correctly.
   - Frame viewer, keyframes, frame stepping, and frame capture are positioned at the lower-right of the video stage.
   - Image zoom, pan, fit, original size, and disabled edit action.
   - Controlled document/PDF iframe preview with disabled edit action.
   - Native audio playback, best-effort client waveform generation, poster fallback, and disabled edit action.
   - Existing text, prompt, prompt template, 3D, and other fallbacks remain available.
3. Added the presentation-only edit workspace for image, video, audio, document, and PDF:
   - “Enter edit mode” remains available even when no usable Representation exists.
   - Close and tool-category navigation are enabled.
   - Save, Reset, Undo, Redo, adjustments, annotations, trims, filters, and every content-changing action are disabled with accessible labels and Tooltip explanations.
   - Previous/next navigation is hidden and filmstrip switching is disabled while editing; Close restores preview state.
4. Added Preview/Structure switching and reusable hierarchy, lineage, and references/usages graphs with pan, zoom, fit-to-content, read-only node dialogs, local retry/error states, and explicit empty/permission states.
5. Added `canReadReferences` from `/api/v1/me` permission `asset.reference.read`. Reference, Representation, content, and storage access are independently gated. Blob and StorageBackend details are lazy-loaded only for administrators after node selection.
6. Added `/assets/library/:assetId/details`. The viewer’s “Full details” action and the detail-page return action preserve the asset ID, query string, and viewer context.
7. Preserved overview, versions, source relationships, usages, technical information, processing records, metadata editing, new-version upload, version switching, and deletion on the independent detail page.
8. Kept Share and top Edit visible but disabled; no sharing or content-editing API behavior is simulated.
9. Removed the duplicate outer Asset Library heading while the viewer route is active.
10. Normalized duplicate editor exports, translation keys, and CSS left by the interrupted patch; updated viewer and frontend design documentation.
11. Restored the Compose production build by explicitly narrowing Video.js `duration()` and `currentTime()` results before comparing them. Video.js types allow both values to be `undefined`; the runtime end-of-playback behavior is unchanged.
12. Unified the video toolbar:
    - “Enter edit mode” is now an icon-only button with the same 32px size, radius, border, background, tooltip, and accessible label contract as the four advanced video tools.
    - Play, picture-in-picture, mute/volume, and fullscreen controls use the same 32px dark-stage button treatment.
    - Enabled and disabled states remain visually distinct; frame viewer, keyframes, frame stepping, and capture remain disabled.
13. Reorganized the video control bar:
    - Play and the explicit `current time / total duration` display are fixed on the left.
    - Volume, picture-in-picture, and fullscreen are pushed to the right in that order.
    - Frame viewer, keyframes, frame stepping, and capture are grouped under a true gear icon rather than a sliders icon.
    - The gear opens an upward `HoverCard` on mouse hover or keyboard focus and can also be toggled by click; all four contained actions remain disabled.
    - The custom-action group and native playback group use a deliberate 8px separation, while buttons within each group use 4px spacing and a shared baseline.
    - The vertical volume panel is centered directly above the volume button with a compact bordered surface.
14. Consolidated the image editor entry:
    - Removed the disabled “Edit image” action from the image preview toolbar.
    - Moved “Enter edit mode” into the same image toolbar as an enabled icon button with Tooltip and `aria-label`.
    - Removed the duplicate stage-level image editor entry when a preview URL is available; the stage-level entry remains as the no-Representation fallback.
    - Removed the now-unused `workspace.editImage` locale key in both languages.
15. Simplified the bottom filmstrip:
    - Removed the media-type color dot from the upper-right corner of every filmstrip item.
    - Kept thumbnail or media-type fallback, filename, and the active item's blue selection border unchanged.
16. Improved filmstrip browsing:
    - Wheel down/right over the filmstrip navigates to the next loaded asset; wheel up/left navigates to the previous loaded asset.
    - Wheel navigation is scoped to the filmstrip and disabled while the edit workspace disables filmstrip interaction.
    - A `180ms` lock prevents one touchpad gesture from skipping multiple assets.
    - Audio and video items show a centered, non-interactive play marker; image and other item types do not.

## Files added or modified

- `web/src/App.tsx`
- `web/src/pages/Assets.tsx`
- `web/src/components/ui/asset-viewer.tsx`
- `web/src/components/ui/asset-media-viewer.tsx`
- `web/src/components/ui/asset-structure-view.tsx`
- `web/src/components/ui/asset-editor-workspace.tsx`
- `web/src/components/ui/index.ts`
- `web/src/components/ui/asset-viewer.test.tsx`
- `web/src/components/ui/asset-media-viewer.test.tsx`
- `web/src/components/ui/asset-structure-view.test.tsx`
- `web/src/components/ui/asset-editor-workspace.test.tsx`
- `web/src/i18n/locales/en-US/asset-library.json`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/src/styles/components.css`
- `web/src/test/setup.ts`
- `web/package.json`
- `web/package-lock.json`
- `web/tsconfig.tsbuildinfo`
- `docs/asset-workspace-frontend-redesign.md`
- `docs/frontend-system-design.md`
- `docs/HANDOFF.md`

No files were removed.

## Key architectural and design decisions

- `/assets/library/:assetId` is the context-preserving viewer; `/assets/library/:assetId/details` is the complete-detail page.
- The top Edit control remains disabled. A separate preview-stage entry opens a read-only editing capability preview so the future editing information architecture can be evaluated without inventing contracts or fake saves.
- Only image, video, audio, document, and PDF expose the edit workspace. Other released asset types keep their current preview/fallback behavior.
- The editor workspace is presentation-only until a released editing contract exists. It must not create versions, mutate metadata, upload edited content, or show success feedback.
- `asset.reference.read`, `asset.representation.read`, `asset.content.read`, and administrator-only `asset.storage.read` remain separate frontend projections.
- Storage permission does not bypass Representation visibility. Blob and StorageBackend fields are only fetched through administrator-only node inspection.
- The implementation reuses existing Button, Slider, Dialog, Tooltip, Toast, media-access helpers, spacing variables, and theme styles.
- Video playback deliberately uses Video.js; local code manages React mount/disposal, OmniMAM styling, and non-contract advanced-tool placeholders only.
- Compact video actions use one icon-button pattern. Action names remain available through `aria-label` and hover/focus tooltips rather than visible button text.
- The unavailable frame tools use the shared `HoverCard` primitive instead of a custom-positioned overlay. The grouped tools remain discoverable without presenting them as enabled capabilities.
- The image editor entry reuses the existing compact image-tool button pattern. It opens only the existing presentation-only editor and does not imply a released content-editing contract.
- Filmstrip media type remains readable through the thumbnail or localized fallback label; the removed color dot was decorative and did not represent status.
- The filmstrip play marker is presentational and pointer-transparent. The filmstrip item remains the single interactive control, avoiding nested buttons.
- Filmstrip wheel navigation uses only the already loaded browsing context and the existing `onNavigate` path; it does not issue a new query or change list semantics.

## API, schema, and configuration changes

- No OpenAPI, generated client, backend schema, error code, permission code, or business state changes.
- Added frontend runtime dependency `video.js@8.23.9`; removed `@vidstack/react`.
- Frontend `AssetPermissions` includes `canReadReferences`.
- `AssetViewer` accepts explicit content/reference/Representation/storage permissions and `onOpenFullDetails`.
- New frontend route: `/assets/library/:assetId/details`.
- The Compose build fix changes no API, schema, dependency, or configuration.
- The video toolbar unification changes no API, schema, permission, dependency, or configuration.
- The control-bar reorganization adds only the `workspace.videoTools` locale key; it changes no API, schema, permission, dependency, or runtime configuration.
- The image-toolbar consolidation removes only the unused `workspace.editImage` presentation key; it changes no API, schema, permission, dependency, or runtime configuration.
- Removing filmstrip dots changes presentation only; it does not remove or reinterpret any media type or status field.
- Filmstrip wheel navigation and playable-media markers change frontend interaction/presentation only; no API, schema, permission, dependency, or configuration changed.

## Verification completed

- `npm run typecheck`: passed after the Video.js value narrowing fix.
- Targeted viewer/media/structure/editor tests: 4 files, 13 tests passed.
- Full `npm test`: 23 files, 91 tests passed.
- `npm run check:i18n`: passed.
- `npm run build`: passed.
- `git diff --check`: passed.
- `make compose`: passed after reproducing the original TypeScript failure; built `frontend:9ea7b2d`, recreated `omnimam-frontend`, and exited successfully.
- Compose runtime check: `omnimam-frontend` is running on port `9990`, and `http://127.0.0.1:9990/` returns HTTP 200.
- Latest video-control verification: the focused test passed with real mouse-hover expansion and asserted the `volume / picture-in-picture / fullscreen` DOM order; `npm run check:i18n`, `npm run typecheck`, and `npm run build` passed; `make compose` rebuilt and restarted `frontend:9ea7b2d`; runtime HTTP check returned 200.
- Browser QA passed at `1440×900`, `1024×768`, and `390×844`:
  - Viewer route has no duplicate outer heading.
  - Share/top Edit remain disabled.
  - Edit workspace opens without a preview Representation.
  - Save/history/media edit actions remain disabled.
  - Close restores preview and filmstrip interaction.
  - Structure hierarchy renders with permission restrictions.
  - Full-details navigation and return preserve the asset and query string.
- Browser smoke check confirmed the video “Enter edit mode” action opens the editor workspace and disables filmstrip switching. The connected backend’s two video fixtures have no usable Representation, so live seek and vertical-volume dragging could not be exercised against those records; targeted component tests cover Video.js progress, its single vertical volume panel, and the lower-right advanced tools.
- The latest targeted unit run has one pre-existing test-harness failure in `asset-media-viewer.test.tsx`: JSDOM lacks `CSS.supports` for Video.js, and the replay test does not observe the asynchronous Video.js `ended` bridge. This does not affect TypeScript compilation, the production image build, container startup, or the HTTP runtime smoke check.
- Latest image-toolbar verification: all 6 `asset-viewer` tests and the focused image-toolbar media test passed; `npm run typecheck`, `npm run check:i18n`, `npm run build`, and `git diff --check` passed. The combined viewer/media run passed 10 of 11 tests and reproduced only the already documented Video.js replay-event harness failure.
- Latest filmstrip verification: all 7 `asset-viewer` tests passed with deterministic virtual items, including an assertion that items render without `.asset-filmstrip-type-dot`; `npm run typecheck`, `npm run check:i18n`, `npm run build`, and `git diff --check` passed.
- Latest filmstrip interaction verification: all 8 `asset-viewer` tests passed, including filmstrip-only wheel navigation and audio/video play-marker coverage; `npm run typecheck`, `npm run check:i18n`, `npm run build`, and `git diff --check` passed.

## Remaining work

- Connect real editing only after SSOT releases explicit content-editing, version-creation, validation, processing, and failure contracts.
- Expand browser/e2e fixtures when controlled Representations are available for every core media type and administrator storage inspection.
- Add a controlled playable video Representation fixture so CI can exercise real pointer dragging on Video.js progress and vertical-volume controls.
- Consider code splitting for the existing large production chunks.

## Known issues and technical debt

- Client-side audio waveform generation can fail because of decoding, browser support, or CORS; the UI intentionally falls back to the audio poster.
- The production build still emits the existing large-chunk warning (`index` bundle and DAG layout worker).
- The Asset Library viewer refactor and Video.js follow-up fixes are committed together as the current implementation baseline.
- The current backend video records expose no usable Representation, which limits live browser playback verification.
- A cold Docker `npm ci` currently takes about 100 seconds and emits an npm advisory-endpoint retirement notice; it is slow but not a build failure.
- Video.js component tests need a stable JSDOM `CSS.supports` shim and explicit player/event cleanup; the current replay test fails even though the production Compose build succeeds.

## Recommended next task

Stabilize the Video.js JSDOM test harness (`CSS.supports`, player readiness, and cleanup), then add a playable-video Representation fixture for seek, pause overlay, vertical volume, replay, and edit-mode E2E coverage.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
