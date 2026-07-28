# Project Handoff

## Current project goal

Fix the Asset Library list returning from asset details with a large blank area at the top after the list was hidden with `display:none`.

## Completed work in this session

1. Read the required SSOT product workflow and Web implementation rules and confirmed the fix is Web-only with no product or API contract changes.
2. Continued from the existing uncommitted `AssetBrowser.active` restoration work.
3. Passed list visibility into the virtualizer through `enabled`, so opening asset details detaches its scroll/resize observers and clears hidden zero-size measurements instead of measuring the `display:none` list.
4. Passed the saved query scroll position as `initialOffset`.
5. On returning to the list, synchronously restored the DOM `scrollTop`, dispatched the scroll event so the virtualizer receives the real offset, and then remeasured; the same restoration is repeated on the next animation frame after layout settles.
6. Kept the query-key restoration marker invalidated while the list is inactive so the same query can restore again after returning from details.
7. Strengthened the component regression test to verify that hidden virtualization is disabled, hidden rows are not rendered, and returning re-enables virtualization with the saved offset and a fresh measurement.
8. Verified the exact live flow against the current source: refresh Asset Library, open an asset, click the top-left close/back button, and inspect the virtual list after return.

## Files modified

- `docs/HANDOFF.md`
- `web/src/components/ui/asset-browser.tsx`
- `web/src/components/ui/asset-browser.component.test.tsx`
- `web/src/pages/Assets.tsx`
- `web/tsconfig.tsbuildinfo` (updated by TypeScript verification)

## Key architectural and design decisions

- `AssetBrowser.active` is the single visibility lifecycle signal shared by the page and the virtualizer.
- Hidden lists disable the virtualizer instead of allowing `ResizeObserver` and row measurement to cache a zero-size viewport.
- Scroll restoration remains keyed by the serialized Asset Library query, but hiding the list resets the one-time restoration guard so the same query is restored on every detail-to-list transition.
- The DOM scroll offset is synchronized before measuring so the virtualizer cannot recalculate from a stale internal row offset.
- The existing `display:none` detail/list workspace structure remains unchanged; the fix is contained in the virtual list lifecycle.

## API, schema, or configuration changes

- None.

## Verification completed

- `npm test -- --run src/components/ui/asset-browser.component.test.tsx src/pages/Assets.test.tsx`: 17/17 tests passed.
- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- Live browser verification on the current Vite source passed:
  - detail open: virtualizer disabled, zero rendered virtual rows;
  - return to list: `scrollTop = 0`;
  - first rendered row: index `0`, `translateY(0px)`;
  - no blank area above the first row.

## Remaining work

- No implementation work remains for this fix.

## Known issues and risks

- The live dataset contained 10 assets, so the browser verification covered the reported refresh/open/back lifecycle at the top of the list. The component regression separately covers restoring a non-zero saved offset (`140px`).
- Untracked `docs/AGENTS.md.bk` predates this session and remains intentionally untouched.

## Recommended next task

Run the same refresh/open/back check on a dataset with enough assets to scroll beyond the first viewport, confirming the saved non-zero position is restored visually.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
