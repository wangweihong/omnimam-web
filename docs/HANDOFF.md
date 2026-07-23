# Project Handoff

## Current project goal

Keep the OmniMAM virtual asset browser aligned with released Asset Library SSOT while preserving the unified list/small/large workspace. The latest task corrected the main Asset Library list-load failure feedback and made the prohibition on yellow inline error blocks an explicit Web implementation rule.

## Completed in this session

1. Read the required SSOT workflow, Web implementation rules, released Asset Library S1/S2, architecture reference, OmniMAM design system, and legacy commit `3ae4160`.
2. Replaced the current inline playback-on-hover behavior with a shared Radix `HoverCard` media surface in list, small, and large modes.
3. Added `200ms` open and `120ms` close delays, keyboard focus support, immediate close on click/double-click/right-click, and cleanup on asset switch or virtual-row unmount.
4. Disabled hover cards when `(hover: hover) and (pointer: fine)` is false; no long-press behavior was added.
5. Added controlled Representation selection: image `preview -> thumbnail -> original`, GIF `original -> preview -> thumbnail`, video `playback -> original`, and visual thumbnail/preview fallback for other media types.
6. Added six-frame Canvas extraction for video and GIF, JPEG quality `0.78`, maximum output width `520px`, initial black-frame filtering, `600ms` frame cycling, and thumbnail/type-poster preparation states.
7. Added AbortController cleanup for Representation reads, access-URL requests, content fetches, video seek listeners, and timers; added a bounded 45-second, 12-item frame cache.
8. Extended `AssetPermissions` with Representation/content read facts and passed their conjunction into `AssetBrowser` as the controlled-preview gate.
9. Updated the asset browser presentation specification with media-only hover behavior, permissions, touch policy, extraction rules, and acceptance criteria.
10. Added focused helper and component coverage for priorities, GIF detection, video sample points, GIF indexes, black-frame detection, frame looping, thumbnail handoff, permission denial, placeholder fallback, request abort, focus delay, immediate close, virtual unmount, and coarse-pointer suppression.
11. During real browser acceptance, corrected list-mode positioning from horizontal to vertical Radix placement because a full-width list row left no horizontal collision space.
12. Narrowed the pointer trigger from the whole asset row/card to the actual thumbnail region. List columns, names, checkboxes, icons, and compact-card text no longer open the preview; keyboard focus on the asset remains supported.
13. Diagnosed empty asset dimensions against the released Asset Library S1/S2, generated web client, live API responses, and the adjacent backend implementation.
14. Confirmed the web reads the correct contract fields (`UserAsset.width` and `UserAsset.height`) in list, viewer, and detail presentations; there is no frontend field mapping loss.
15. Confirmed all seven live assets return zero-valued dimensions, including ready JPEG, PNG, GIF, and MP4 assets; the MP4 duration is also zero.
16. Located the backend gap: upload completion stores only `mime_type` and `size_bytes` in AssetVersion metadata; representation inspection does not extract media metadata; thumbnail generation stores derived thumbnail dimensions only on the thumbnail Representation and never updates the canonical UserAsset width, height, or duration.
17. Assessed adding Blob and Storage Backend tabs to full asset details. Released S1 currently defines only Overview, Versions, Source Relations, Usages, Technical Information, and Processing Records tabs.
18. Confirmed released S2 exposes `blob_id` on AssetRepresentation but has no Blob detail/list endpoint, no Blob read permission, and no asset-scoped Storage Backend projection.
19. Verified the running backend has a global legacy `GET /api/v1/storage-backends` management endpoint, but it returns backend configuration including the local root path and cannot establish which backend owns a Representation Blob because Blob detail is not exposed. `GET /api/v1/blobs/{id}` returns 404.
20. Did not add placeholder or contract-bypassing tabs. The required S1/S2 changes must be released before Web implementation.
21. Verified the reported missing Representation list in the running UI. It already exists under the S1-defined Processing Records tab and renders `detail.representations`; the tested JPEG shows original and thumbnail rows. The issue is discoverability/information architecture rather than missing data or rendering.
22. Did not add a separate Representation tab because released S1 does not define one. If Blob, Storage Backend, and Representation must be peer tabs, update and release the S1 detail-tab taxonomy first.
23. Simplified the video fallback thumbnail in the asset browser and hover preview: retained the `FileVideo` icon, whose file glyph already contains a play mark, and removed the redundant standalone `Play` glyph below it.
24. Replaced the main Asset Library initial list-query `ApiErrorView` with a `toast.error` effect. A failed list request now shows the existing global error toast titled “无法加载素材” and no longer inserts the yellow error block below the filters. Load-more failures retain their existing local retry path.
25. Added a mandatory Web rule prohibiting yellow `error-box`, `ApiErrorView`, or equivalent inline Alert blocks for ordinary request and operation failures. Such failures must use the global error toast; genuinely blocking failures must use a dedicated full-page error/empty state rather than a yellow strip.

## Files added, modified, or removed

Added:

- `web/src/components/ui/asset-hover-preview.tsx`
- `web/src/components/ui/asset-hover-preview.test.tsx`
- `web/src/components/ui/asset-browser.component.test.tsx`

Modified:

- `web/AGENTS.md`
- `web/src/components/ui/asset-browser.tsx`
- `web/src/pages/Assets.tsx`
- `web/src/App.tsx`
- `web/src/styles/components.css`
- `docs/asset-browser-presentation-spec.md`
- `docs/HANDOFF.md`

Removed: none.

`web/tsconfig.tsbuildinfo` was refreshed by TypeScript 5.9.3 during verification and committed at the user's request.

## Key architectural and design decisions

- The static grid/list thumbnail remains a server `thumbnail`; original video is loaded only after the hover surface opens.
- The floating surface contains media or a media-type poster only—no name, metadata, body text, summary, or actions.
- Video fallback posters use only the `FileVideo` glyph; no second standalone play triangle is rendered.
- Pointer activation belongs to the thumbnail element, while keyboard focus remains attached to the complete asset item for accessibility.
- Radix owns viewport collision positioning. List rows use top/bottom placement; compact and large cards use left/right placement.
- Dynamic extraction starts only when both `asset.representation.read` and `asset.content.read` are present.
- Closing the card aborts in-flight work. Completed frame data is cached briefly and with a fixed item bound to control memory.
- Legacy media algorithms were migrated, but legacy fixed coordinates and ad hoc colors were not restored; existing components and theme variables are used.
- Main Asset Library list-load failures are transient operation feedback and use the shared global error toast. The page no longer changes layout by inserting a temporary error block for this failure.

## API, schema, dependency, and configuration changes

- No backend API, route, query parameter, Representation type, schema field, error code, permission code, or business state was added or changed.
- No dependency or configuration change was required; existing `gifuct-js`, Radix, React Query, and generated Asset Library clients are reused.
- Frontend-only permission projection now records `asset.representation.read` and `asset.content.read` in `AssetPermissions`.
- The dimension diagnosis introduced no API, schema, configuration, or source-code change. The released contract already exposes optional `width`, `height`, and `duration_seconds`; the backend currently returns their database zero defaults.

## Verification results

- `npm run typecheck`: passed.
- `npm test`: 14 files, 53 tests passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed; existing large-chunk warnings remain.
- Real local Asset Library acceptance passed with five assets and released permissions on the current source at `1280x720`.
- Video preview produced six unique JPEG frames and returned to the first frame on the seventh sample; observed switching cadence was `600ms`.
- Image enlargement, media-only content, thumbnail/type-poster handoff, selection and route isolation, click-close behavior, and list/small/large view integration passed.
- Component coverage confirms that pointer entry over compact-card metadata does not open the surface, while pointer entry over its thumbnail does.
- Radix surfaces remained inside the viewport after the list-placement correction and caused no page-level horizontal overflow.
- `390x844` narrow viewport had no page overflow. Coarse-pointer suppression is covered by the component test because the in-app viewport override does not emulate pointer hardware.
- Final browser error log was empty.

## Outstanding tasks

1. Backend repository: add video thumbnail generation to the Representation policy/plan and trigger the released backfill path for existing videos with no thumbnail.
2. Optional follow-up: add browser-level GIF acceptance when a real GIF asset is available in the local dataset.
3. Backend repository: implement original-media metadata extraction during AssetVersion processing and atomically persist image/video width and height plus video/audio duration to the canonical UserAsset (and appropriate version/original metadata), then backfill existing zero-valued records.
4. SSOT/backend: define and release Blob and Storage Backend detail presentation for asset details, including asset-scoped response fields, safe redaction, read permissions, errors, and endpoints; then regenerate the Web client and add permission-gated tabs.
5. SSOT/product: decide whether Representation remains the content of Processing Records or becomes a separate peer tab. If separated, define what Processing Records displays so the two tabs do not duplicate the same status facts.

## Known issues and risks

- Existing video asset `98f7a3d6-bff8-4007-8511-d52af0493524` still has no server thumbnail; the hover preview now safely extracts from its ready original, but list tiles continue to show the video poster until the backend task is completed.
- Browser Canvas decoding depends on the browser supporting the selected playback/original codec; failures intentionally retain the thumbnail or type poster.
- The production main bundle and DAG worker still exceed Vite's default chunk warning threshold; this predates the hover change.
- Asset dimensions and video duration remain empty in the Web UI because the backend persists and returns zero values. Inferring them in the browser would only mask the backend data-quality gap and would not repair filtering or other API consumers.
- Blob and Storage Backend tabs cannot be implemented correctly from the released contract. Using the global legacy storage-management endpoint would expose unrelated backend configuration and still would not resolve Blob ownership.
- Representation rows are currently discoverable only after opening Processing Records. Adding a separate tab without redefining Processing Records would create overlapping or duplicate detail content.

## Recommended next task

Update and release Asset Library S1/S2 for safe Blob/Storage Backend detail reads, implement the backend projection, regenerate the Web client, and then add the two permission-gated full-detail tabs. Keep media metadata extraction/backfill as the next independent backend fix.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
