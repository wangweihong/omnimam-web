# Project Handoff

## Current project goal

Complete the Asset Library viewer refactor against `/home/wwhvw/桌面/可视化面板1/素材详情页设计.html`, preserving all released `spec-v1.7.9` asset types, contracts, permissions, and complete-detail capabilities. The five core viewer types also expose a presentation-only edit workspace with no content-changing behavior.

## Completed work in this session

1. Rebuilt the viewer as a compact asset workspace with a dark media stage, hover/focus previous-next navigation, virtualized filmstrip, and collapsible/resizable metadata panel with a mobile drawer.
2. Added media-specific preview behavior:
   - Replaced Vidstack with `video.js` 8.23.9 (Apache-2.0). Video.js now owns play/pause, live progress, draggable seek, mute, vertical volume, fullscreen, picture-in-picture, and media-state behavior.
   - Made the video timeline permanently legible and changed its playhead from a circle to a narrow rectangular marker.
   - Frame viewer, keyframes, frame stepping, and frame capture remain disabled icon-only actions; hover/focus shows only each action name.
   - Video.js uses exactly one non-inline `VolumePanel`, providing vertical volume dragging and mute/unmute without duplicated controls. Asset navigation remains left/right, and video-focused arrow keys are excluded from asset switching.
   - The flexible progress control is no longer covered by the edit entry; the video edit entry now sits at the upper-left of the stage.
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

## API, schema, and configuration changes

- No OpenAPI, generated client, backend schema, error code, permission code, or business state changes.
- Added frontend runtime dependency `video.js@8.23.9`; removed `@vidstack/react`.
- Frontend `AssetPermissions` includes `canReadReferences`.
- `AssetViewer` accepts explicit content/reference/Representation/storage permissions and `onOpenFullDetails`.
- New frontend route: `/assets/library/:assetId/details`.

## Verification completed

- `npm run typecheck`: passed.
- Targeted viewer/media/structure/editor tests: 4 files, 13 tests passed.
- Full `npm test`: 23 files, 91 tests passed.
- `npm run check:i18n`: passed.
- `npm run build`: passed.
- `git diff --check`: passed.
- `make compose`: passed; built `frontend:7c39511`, recreated `omnimam-frontend`, and exited successfully.
- Compose runtime check: `omnimam-frontend` is running on port `9990`, nginx startup logs are clean, and `http://127.0.0.1:9990/` returns HTTP 200.
- Browser QA passed at `1440×900`, `1024×768`, and `390×844`:
  - Viewer route has no duplicate outer heading.
  - Share/top Edit remain disabled.
  - Edit workspace opens without a preview Representation.
  - Save/history/media edit actions remain disabled.
  - Close restores preview and filmstrip interaction.
  - Structure hierarchy renders with permission restrictions.
  - Full-details navigation and return preserve the asset and query string.
- Browser smoke check confirmed the video “Enter edit mode” action opens the editor workspace and disables filmstrip switching. The connected backend’s two video fixtures have no usable Representation, so live seek and vertical-volume dragging could not be exercised against those records; targeted component tests cover Video.js progress, its single vertical volume panel, and the lower-right advanced tools.
- Latest targeted verification after progress/volume/time changes: `asset-media-viewer.test.tsx` and `asset-viewer.test.tsx`, 9 tests passed. Per user instruction, full tests, typecheck, i18n, and production build were not rerun after these latest layout changes.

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

## Recommended next task

Add a stable playable-video Representation fixture first, then cover Video.js seek, pause overlay, vertical volume, and edit-mode entry in E2E before expanding the remaining media/storage fixtures.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
