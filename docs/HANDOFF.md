# Project Handoff

## Current project goal

Restore double-click navigation from a parent collection into its child collections in the Asset Library workspace.

## Completed work in this session

1. Traced collection navigation through `CollectionFolderBrowser`, `AssetCollectionsPage`, and the enclosing `AssetBrowser`.
2. Identified that grid-mode `AssetBrowser` treated child collection cards as blank marquee-selection space, captured the pointer on mouse-down, and prevented reliable double-click delivery.
3. Added a stable `data-collection-id` marker to collection cards.
4. Excluded collection cards from the parent browser's marquee-selection and blank-context-menu handlers.
5. Added a regression test covering a child collection embedded inside `AssetBrowser`.
6. Verified two-level navigation with live local data: double-clicked root collection `xxx`, then child collection `sssfff`, and confirmed the child URL and heading.

## Files modified

- `docs/HANDOFF.md`
- `web/src/components/ui/asset-browser.component.test.tsx`
- `web/src/components/ui/asset-browser.tsx`
- `web/src/components/ui/collection-workspace.tsx`
- `web/tsconfig.tsbuildinfo`

## Key architectural and design decisions

- Collection cards use a dedicated `data-collection-id` interaction boundary instead of a broad `[role="button"]` exclusion, so blank-space marquee selection remains available without suppressing unrelated controls.
- The fix remains inside shared collection/browser components and applies consistently to small and large grid modes.
- Existing keyboard navigation and list-mode behavior are unchanged.

## API, schema, or configuration changes

- None.

## Verification completed

- `npm test -- --run src/components/ui/asset-browser.component.test.tsx src/components/ui/collection-workspace.test.tsx`: 19/19 tests passed.
- `npm run build`: passed; the existing large-chunk warning remains.
- In-app browser verification passed on `http://127.0.0.1:5173` for library-root-to-collection and parent-to-child-collection double-click navigation.
- Browser console contained no errors during verification.

## Remaining work

- No remaining work for this fix.

## Known issues and risks

- The production build retains its existing chunk-size warning.
- Untracked `docs/AGENTS.md.bk` predates this session and remains intentionally uncommitted.

## Recommended next task

Continue with the next Asset Library interaction issue or the outstanding disposable-database deletion E2E matrix.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
