# Project Handoff

## Current project goal

Keep the Asset Library and Collection workspace deployable, visually consistent, and aligned with the released asset-library S1/S2 contracts. The latest task changed Asset list-view columns so the selection checkbox appears before the sequence number in both the main Asset Library and Collection workspace.

## Completed work in this session

1. Moved “Back to parent” from the current-Collection header to the end of the Collection breadcrumb.
2. Replaced the visible text action with an `ArrowUp` icon-only shadcn `Button`.
3. Reused the existing localized `collections.backToParent` label for both `aria-label` and the hover/focus `Tooltip`.
4. Preserved the existing parent-resolution behavior:
   - A child Collection returns to its parent.
   - A root Collection returns to the Asset Library Collection root.
5. Verified in the local browser that the action:
   - Is inside the `Asset Library hierarchy` navigation after the current Collection.
   - Contains an SVG and no visible text.
   - Shows the localized action name on hover.
   - Is no longer rendered in the current-Collection header.
6. Made every Collection name in the breadcrumb a navigation button, including the current Collection.
7. Preserved current-level emphasis with darker, semibold text and `aria-current="page"`.
8. Verified in a two-level live Collection path that the root, ancestor, and current Collection are all buttons and that clicking an ancestor returns directly to that Collection.
9. Strengthened the breadcrumb’s navigation affordance:
   - Replaced slash separators with compact `ChevronRight` icons.
   - Added a restrained link underline and pointer cursor to every navigable name.
   - Added animated hover/focus background, border, underline, shadow, and focus-ring feedback.
   - Kept the current Collection distinct with a subtle surface, border, darker text, and semibold weight.
10. Added Collection-card double-click entry:
   - A pointer single click no longer changes the Collection route.
   - A pointer double click enters the selected root or nested Collection.
   - Enter and Space continue to enter the focused Collection.
   - The existing context-menu “Open collection” action remains available.
11. Changed the Collection breadcrumb link palette:
   - Light theme uses `#2563EB`.
   - Dark theme uses `#60A5FA`.
   - Root, ancestor, and current Collection names use the same blue family.
   - Underlines, hover/focus surfaces, borders, and focus outlines derive from the same theme-aware blue.
12. Removed the visible “All” option from the current-Collection content filters.
13. Kept the internal unfiltered state as the default, so direct child Collections and associated Assets render together without an active filter.
14. Made “Child collections” and “Assets” mutually exclusive toggle filters:
    - Clicking an inactive type filters to that type.
    - Clicking the active type again clears the filter and restores mixed content.
    - Switching directly to the other type updates the filter without an intermediate reset.
15. Reused the “All assets” media-type filter treatment for the active Collection filter: blue border, blue-tinted background, blue text, and inset underline.
16. Added `aria-pressed` state and an accessible filter-group label.
17. Hid the content-type filter group at the Collection root, where the API only provides top-level Collections and an Asset filter would be misleading.
18. Moved the select-all checkbox before the sequence header in the shared Asset list header.
19. Moved each Asset row checkbox before its sequence number in both standard and compact Collection list variants.
20. Preserved mixed Collection-list alignment by adding an empty selection cell to child-Collection rows, then placing their sequence number in the second column and grouping the folder icon with the name cell.
21. Swapped the first two Collection-list column widths to `44px / 56px` for selection and sequence respectively.

## Files added, modified, or removed

- Modified `web/src/pages/AssetCollections.tsx`.
- Modified the Collection breadcrumb styles in `web/src/styles/components.css`.
- Modified `web/src/components/ui/collection-workspace.tsx`.
- Updated `web/src/components/ui/collection-workspace.test.tsx`.
- Modified `web/src/components/ui/asset-browser.tsx`.
- Updated `web/src/components/ui/asset-browser.component.test.tsx`.
- Modified `web/src/components/ui/collection-workspace-state.ts`.
- Updated `web/src/components/ui/collection-workspace-state.test.ts`.
- Modified `web/src/i18n/locales/zh-CN/asset-library.json`.
- Modified `web/src/i18n/locales/en-US/asset-library.json`.
- Updated tracked `web/tsconfig.tsbuildinfo` during typecheck/build verification.
- Refreshed `docs/HANDOFF.md`.
- No files were added or removed by this task.

## Key architectural and design decisions

- Parent navigation remains part of the existing Collection hierarchy behavior and does not introduce a new route or state.
- The icon button uses shared `Button` and `Tooltip` primitives rather than a page-local control.
- `ArrowUp` represents moving one level upward in the hierarchy.
- The action remains available only when a current Collection exists; the Collection root does not render a redundant parent action.
- The existing internationalized label is the single source for the accessible name and Tooltip text.
- Every Collection breadcrumb item uses the existing `goToCollection` route helper; no duplicate hierarchy navigation logic was introduced.
- The current Collection remains visually identifiable and exposes `aria-current="page"` even though it is clickable per the explicit product requirement.
- The breadcrumb uses compact directional separators and link-like interaction feedback rather than additional labels, badges, or decorative UI.
- Keyboard focus receives the same navigation emphasis as pointer hover, plus an explicit 2px focus outline.
- Collection cards follow desktop-library interaction semantics: pointer double click enters, while keyboard Enter/Space and the explicit context-menu action provide non-pointer alternatives.
- Breadcrumb blue is intentionally local to the Collection workspace because the global `--accent` token is neutral black/white in the current theme; no global theme semantics were changed.
- “All content” is represented by no active content-type filter and no `filter` URL parameter; it is no longer a separate visible option.
- Collection content filters reuse the existing `asset-type-filter is-active` styling contract instead of defining a second selected-state design.
- Content-type filtering remains local presentation/query state and introduces no API, schema, permission, error-code, or business-state changes.
- The user explicitly requested the `checkbox / sequence / identity` order, overriding the Web guideline's default `sequence / checkbox / identity` order for Asset lists.
- The shared `AssetBrowser` remains the single implementation for main-library and Collection Asset rows; the two views are not allowed to drift.
- Child-Collection rows do not render a disabled checkbox; they reserve the selection column as an empty alignment cell.

## API, schema, or configuration changes

- No OpenAPI, generated client, backend schema, error code, permission code, business state, dependency, route, or configuration changes.

## Verification completed

- `npm run typecheck`: passed.
- Latest targeted AssetBrowser and Collection tests: 2 files, 18 tests passed.
- Full `npm test`: 24 test files and 106 tests passed; the existing `AssetMediaViewer > shows a central replay action when playback ends` JSDOM harness test remains the sole failure.
- `npm run check:i18n`: passed.
- `npm run build`: passed.
- `git diff --check -- web/src/pages/AssetCollections.tsx`: passed.
- Browser QA passed against the Vite development build using a live two-level Collection hierarchy:
  - Two `ChevronRight` separators rendered for three hierarchy levels.
  - Every hierarchy name exposed underline and pointer affordance.
  - The current Collection rendered with a surface, border, and semibold emphasis.
  - Keyboard focus settled to the expected emphasized background, border, solid underline, and 2px focus outline.
- Browser QA confirmed both a root Collection and a nested child Collection remain on the current route after a single click and navigate to the correct Collection after a double click.
- Browser QA confirmed computed breadcrumb text colors of `rgb(37, 99, 235)` in the light theme and `rgb(96, 165, 250)` in the dark theme for both ancestor and current levels; the original light-theme setting was restored after verification.
- Browser QA for the latest filter change confirmed:
  - The default current-Collection view exposed only “Child collections” and “Assets” filter buttons, both with `aria-pressed="false"`.
  - The default view rendered two child Collections and one associated Asset together.
  - Clicking “Child collections” set `filter=collections`, hid the Asset, and exposed the blue selected treatment (`rgb(37, 99, 235)` border, `rgba(37, 99, 235, 0.12)` background, and inset blue underline).
  - Clicking “Child collections” again removed the URL filter parameter, reset `aria-pressed` to false, and restored the Asset.
- Browser QA for the latest list-column change confirmed:
  - The header columns render as a `44px` selection column, `56px` sequence column, then the shared name column.
  - Asset rows render the checkbox first and sequence second.
  - Child-Collection rows reserve an empty selection cell, render sequence second, and begin their name cell at the same horizontal position as Asset names.
- The production build still emits the existing large-chunk warning.

## Remaining work

- No remaining work for the Asset checkbox/sequence column order, Collection content filter, breadcrumb navigation, blue palette, or Collection double-click changes.
- Continue broader Asset Library verification without discarding the existing working-tree changes.
- Real content editing must remain presentation-only until SSOT releases explicit editing/version contracts.

## Known issues and technical debt

- The production build has the existing large JavaScript chunk warning.
- The Video.js JSDOM harness still needs stable `CSS.supports`, player-readiness, event, and cleanup handling.
- The current full-suite failure is `AssetMediaViewer > shows a central replay action when playback ends`; the synthetic `ended` event does not surface the expected replay control in JSDOM.
- The connected backend lacks a controlled playable video Representation fixture for complete seek, volume, replay, and edit-mode browser coverage.

## Recommended next task

Stabilize the Video.js JSDOM test harness, then add a controlled playable-video Representation fixture for media-control E2E coverage.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
