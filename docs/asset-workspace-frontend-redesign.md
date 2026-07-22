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
- Desktop uses a resizable media/information split. Mobile keeps the media full width and opens metadata in a viewer-scoped drawer.
- Image viewing uses `react-zoom-pan-pinch` with delta-weighted smoothing disabled and a fixed `0.04` wheel step; video and audio use browser controls; text uses current-version canonical content; documents use the controlled preview URL; 3D remains poster-only.
- The former detail implementation is embedded as the viewer's full-detail mode. Overview, version history, lineage, usages, technical information, processing records, metadata editing, new-version upload, version switching, and deletion remain available.

## Contract Boundaries

- No OpenAPI, permission, error, state, or generated-client changes are introduced.
- Storyboards, dedicated proxy profiles, waveform data, interactive 3D, bulk archive/delete, favorite, and canvas/application handoff remain disabled or deferred until released contracts exist.
- Keyword and semantic search share one input and map to the mutually exclusive `keyword` and `natural_language_query` parameters.

## Verification

- Unit coverage includes URL parsing/serialization, density calculations, representation selection, and existing thumbnail fallback behavior.
- Responsive acceptance covers `1440x900`, `1024x768`, and `390x844`, including internal scrolling, viewer sizing, mobile metadata drawer, and horizontal overflow.
