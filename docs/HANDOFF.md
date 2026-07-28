# Project Handoff

## Current project goal

Keep the Asset Library video viewer reliable on first play, seeking, replay, and volume interactions.

## Completed work in this session

1. Read the repository SSOT workflow, Web UI rules, and the released asset-library S1/S2 sources relevant to preview and playback.
2. Diagnosed the volume slider opening while the pointer was on the progress bar above the volume button.
3. Removed the custom always-on `left: -36px` override from the vertical volume control. Video.js can now keep the collapsed slider off-screen and move it into place only when the volume panel is actually hovered, focused, active, or being adjusted.
4. Preserved the existing volume button size, expanded slider dimensions, border, background, and visual alignment.
5. Reproduced the first-play path with the user-selected `堕落天使.mp4` against the real backend and confirmed it uses the full-file Blob fallback because the content endpoint currently ignores Range requests.
6. Confirmed the asset is standard H.264 Main + AAC with a zero start time; direct browser playback is healthy, isolating the compatibility issue to the Video.js Blob startup path.
7. Added a one-time 1ms initial playback seek when playback starts at exactly 0. This primes decoding/compositing in affected Chromium/Electron environments without changing later resume, user seek, or replay positions.
8. Added regression coverage proving the initial nudge occurs once and is not repeated on later play events.

## Files modified

- `web/src/styles/components.css`
- `web/src/components/ui/asset-media-viewer.tsx`
- `web/src/components/ui/asset-media-viewer.test.tsx`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- Video.js remains responsible for the collapsed and expanded positioning states of its vertical volume control.
- OmniMAM styling continues to control the volume slider's dimensions and appearance, but no longer overrides the hidden-state position.
- The volume false-hover fix is CSS-only because that behavior came from an invisible hit area, not from React click handling or control ordering.
- The first-frame workaround is scoped to the first `play` event at time 0 and uses an imperceptible 1ms seek. It does not run after the user has selected another position or on subsequent pause/resume cycles.

## API, schema, or configuration changes

- No API, schema, permission, error code, dependency, or runtime configuration changed.

## Verification completed

- `npm test -- --run src/components/ui/asset-media-viewer.test.tsx`: 9/9 passed.
- `npm test`: 31 files and 141/141 tests passed.
- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed; the existing large-chunk warning remains.
- `git diff --check`: passed.
- In-app browser verification with `堕落天使.mp4`: first click produced `readyState=4`, `paused=false`, and continuous time progress from 0.09s to 2.24s; two consecutive center-frame captures differed without dragging the progress bar.

## Remaining work

- No implementation work remains for the reported volume-slider false-hover issue.
- No implementation work remains for the reported first-play frozen-frame issue.

## Known issues and risks

- The production build retains the existing JavaScript chunk-size warning.
- Untracked `docs/AGENTS.md.bk` predates this task and remains untouched.
- The seekable-source, replay, volume hit-area, and first-frame changes are included together as one cohesive video-viewer fix.

## Recommended next task

Replace the Application Platform "New Template Version" JSON editor with the existing Provider capability parameter editor while preserving version-specific source selection semantics.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
