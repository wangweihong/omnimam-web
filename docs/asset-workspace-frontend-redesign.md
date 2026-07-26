# Asset Workspace Frontend Redesign

## Goal

Replace the page-oriented asset list and administration-style detail route with one asset-centric workspace that preserves browsing context while users inspect media and metadata.

## Workspace Architecture

- `/assets/library/:assetId?` renders one persistent `Assets` workspace. The optional asset ID opens the viewer without unmounting the browser.
- Search, exact filters, sorting, view mode, and density are encoded in the URL. Zustand stores the local selection, focus, scroll snapshots, panel width, and view preferences. Density controls live at the far right of a compact `36px` fixed workspace footer so resizing remains available without occupying the query toolbar.
- The fixed result header remains available in list and grid layouts. Sortable headers cycle descending, ascending, and default states; one icon button cycles list, small-grid, and large-grid layouts.
- Pointer interaction follows a desktop media-browser model: single click selects without opening UI, double click opens the viewer, right click opens item or multi-selection actions, Shift-click extends a range, and grid modes support blue drag-marquee selection. Grid cards do not show persistent checkboxes; list mode retains its selection column.
- Item and batch operations are contextual rather than permanently occupying a table column or toolbar. Unsupported download, backup, bulk archive, and bulk delete actions stay disabled until released contracts exist. The fixed footer shows loaded and selected counts together.
- The released page-number API is adapted to `useInfiniteQuery`. The adapter can be replaced by a cursor implementation after SSOT publishes a cursor contract.
- `AssetBrowser` virtualizes rows with TanStack Virtual. Grid rows calculate their column count from the measured browser width and the preferred card size.
- Thumbnail, preview, and playback access URLs are requested only for rendered assets and cached by current version and representation purpose.

The implemented list, small-grid, large-grid, sorting, selection, and contextual-operation rules are maintained separately in [asset-browser-presentation-spec.md](asset-browser-presentation-spec.md).

## Viewer Architecture

- `AssetViewer` uses the currently loaded query result as its previous/next and filmstrip context. Direct share links remain valid but intentionally do not invent a surrounding result context.
- Video playback uses the Apache-2.0-licensed Video.js player instead of locally maintained playback state and sliders. Video.js owns play/pause, live progress updates, seek dragging, fullscreen, picture-in-picture, mute, and volume behavior.
- Video.js is configured with one `VolumePanel` using `inline: false`, positioned on the right side of the control bar after the flexible progress control. It provides a single vertical volume slider and mute/unmute control. Asset navigation remains left/right, while video-focused arrow keys are not reused for asset switching.
- The control bar shows current time and total duration, never the default negative remaining-time countdown. The video edit entry is positioned at the upper-left of the stage so it cannot intercept pointer dragging on the bottom progress control.
- Controlled video access URLs are passed to Video.js as typed sources using the selected Representation MIME type, with an asset-format fallback. This prevents extensionless signed URLs from being misclassified.
- Frame viewer, keyframes, frame stepping, and frame capture stay unavailable until a released contract exists. They are compact icon-only controls at the lower-right of the video stage whose action names appear on hover or keyboard focus.
- Desktop uses a resizable media/information split. Mobile keeps the media full width and opens metadata in a viewer-scoped drawer.
- Image viewing uses `react-zoom-pan-pinch` with delta-weighted smoothing disabled and a fixed `0.04` wheel step. Video uses Video.js and disposes each player instance when the asset or mode changes. Audio keeps native playback and generates a best-effort read-only waveform in the browser. Text uses current-version canonical content, documents use the controlled preview URL, and 3D remains poster-only.
- Image, video, audio, document, and PDF previews expose an “Enter edit mode” presentation workspace. Close and tool-category navigation work; Save, Reset, Undo, Redo, adjustments, annotations, trimming, and every content-changing action remain disabled until a released editing contract exists. Entering this workspace hides previous/next navigation and disables filmstrip switching, including when no preview Representation is available.
- `/assets/library/:assetId/details` hosts the complete detail implementation. The viewer passes through the current query string, and the detail back action returns to the same asset viewer. Overview, version history, lineage, usages, technical information, processing records, metadata editing, new-version upload, version switching, and deletion remain available.
- Preview and Structure are peer viewer modes. Structure provides hierarchy, lineage, and references/usages graphs with pan, zoom, fit-to-content, and read-only node dialogs.

## Contract Boundaries

- No OpenAPI, permission, error, state, or generated-client changes are introduced.
- `asset.reference.read`, `asset.representation.read`, `asset.content.read`, and administrator-only `asset.storage.read` are projected separately. Blob and StorageBackend requests are made only after an administrator opens the corresponding graph node.
- Sharing, actual media editing, storyboards, dedicated proxy profiles, persisted waveform data, interactive 3D, bulk archive/delete, favorite, and canvas/application handoff remain disabled or deferred until released contracts exist.
- Keyword and semantic search share one input and map to the mutually exclusive `keyword` and `natural_language_query` parameters.

## Verification

- Unit coverage includes URL parsing/serialization, density calculations, representation selection, thumbnail fallback behavior, media controls/fallbacks, editor entry and disabled actions, structure permissions, and storage restrictions.
- Responsive acceptance covers `1440x900`, `1024x768`, and `390x844`, including internal scrolling, viewer sizing, mobile metadata drawer, and horizontal overflow.
