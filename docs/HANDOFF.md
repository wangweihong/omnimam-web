# Project Handoff

## Current project goal

Create a coherent local checkpoint for the completed Asset Library interaction, delete-failure feedback, documentation, and style-audit work.

## Completed work in this session

1. Preserved the existing Asset Library workspace change that removes the selection-only secondary batch toolbar while retaining multi-selection, footer selection count, and context-menu batch actions.
2. Preserved the associated presentation specification and CSS cleanup.
3. Reproduced the current Asset Library page in the local browser without issuing another delete request.
4. Confirmed from API and nginx logs that the browser sent `DELETE /api/v1/assets/ce906276-d34d-464b-9d5f-5b10da5c11e9?hard_delete=true` twice and the query parameter reached the backend.
5. Confirmed both requests were rejected in the synchronous hard-delete path with `asset_permanent_delete_blocked` (`150607`), despite HTTP status 200 as required by the JSON business-error convention.
6. Confirmed the database still contains active Artifact `cd440ea6-2b24-4d87-b28f-94508fd1ece1`, produced by application run `5f3d2f31-015a-4fc2-af9c-460048e3e03d`, referencing the asset. The hard-delete store correctly treats this as a blocking reference.
7. Confirmed hard deletion is synchronous and does not create a Task, so the absence of a Task Center failure is expected.
8. Traced the frontend request path: the API client recognizes the HTTP 200 business-error body and throws; `AssetDeleteDialog` catches it and renders the error only inside the dialog. Request timing shows no post-delete list invalidation, so the success callback was not executed.
9. Updated the shared `AssetDeleteDialog` failure branch to show a localized global error toast in addition to the existing dialog-local error.
10. Added a component regression test covering both feedback surfaces for `asset_permanent_delete_blocked`-style failures.
11. Added localized toast titles for English and Simplified Chinese.
12. Audited the frontend style stack and confirmed that documented SSOT/Web/design-system rules are implemented through a mixed Tailwind v4 + shadcn + global CSS architecture.
13. Traced the effective CSS inputs: `theme.css`, `tokens.css`, `layout.css`, `components.css`, `app.css`, page-level `AIChat.css`, third-party React Flow/video.js styles, Tailwind utilities, component variants, inline styles, responsive media queries, and the runtime `.dark` class.
14. Reviewed the complete working-tree diff and created one local Asset Library checkpoint commit from all nine tracked files; no untracked files were included.

## Files modified

- `web/src/pages/Assets.tsx` (existing toolbar removal)
- `web/src/styles/components.css` (existing toolbar style cleanup)
- `docs/asset-browser-presentation-spec.md` (existing interaction specification update)
- `web/src/components/ui/asset-delete-dialog.tsx`
- `web/src/components/ui/asset-delete-dialog.test.tsx`
- `web/src/i18n/locales/en-US/asset-library.json`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/tsconfig.tsbuildinfo` (updated TypeScript incremental build metadata)
- `docs/HANDOFF.md` (merged current implementation state and diagnostic findings)

## Key architectural and design decisions

- Asset selection no longer inserts a secondary toolbar or changes the workspace's vertical layout; batch actions remain in the selected-assets context menu.
- The backend is behaving according to the released contract: permanent deletion must be blocked while an active Artifact references the asset.
- Request-level delete failures are handled centrally in `AssetDeleteDialog`, so list, detail, Collection, and recycle-bin entry points receive the same global error toast behavior.
- The dialog-local error remains authoritative for persistent modal feedback; the toast adds transient global visibility.
- Toast details use `getLocalizedErrorMessage` before display so HTTP 200 business errors retain their localized SSOT message.
- `reference_count=0` in Asset detail is only a lightweight summary and is not authoritative for permanent deletion; the store performs its own strong-reference checks.
- Styling authority is ordered conceptually as released SSOT product semantics, then `web/AGENTS.md` UI rules, then the OmniMAM design-system principles where SSOT is silent. Runtime CSS still resolves by the browser cascade, specificity, source order, CSS layers, and `!important`.
- `web/src/styles/theme.css` is the shadcn/Tailwind theme entry and semantic color source; `tokens.css` adds spacing, typography, radius, shadow, and layout aliases; `layout.css` owns the shell/navigation; `components.css` owns most business UI styling; `app.css` supplies resets and legacy aliases.

## API, schema, or configuration changes

- None.

## Remaining work

- No remaining implementation work for the selection-toolbar removal.
- Decide whether the UI should expose readable blocking-reference details, which may require a released SSOT/API contract change if the current error payload is insufficient.
- If the asset truly needs removal, delete or detach the owning Artifact through its supported lifecycle before retrying hard deletion; do not bypass the strong-reference check.

## Known issues and technical debt

- The Asset detail reports `reference_count=0` while permanent deletion is blocked by an active Artifact, which can mislead users even though the summary is intentionally non-authoritative.
- While a modal Dialog is open, Radix marks external toast DOM as `aria-hidden`; the dialog-local `role=alert` remains the accessible error announcement while the toast provides visual global feedback.
- The style system has two parallel authoring modes: Tailwind/shadcn utility classes and roughly 9,000 lines of unlayered global business CSS. High-specificity selectors and 32 `!important` declarations can override component defaults, making local impact difficult to predict.
- `components.css` is a broad cross-domain file rather than domain-scoped styles. `AIChat.css` adds another 1,496-line page stylesheet, while React Flow and video.js inject third-party defaults.
- Token usage is incomplete: several shell, workflow, asset, and collection rules still use hard-coded colors, radii, spacing, and breakpoints. Inline styles are mostly used for runtime geometry/progress/color values, but they have the highest normal author priority for those properties.

## Verification completed

- `npm run typecheck` (passed)
- `npm test` (39 files, 177 tests passed)
- `npm run check:i18n` (7 namespaces and 2 locales passed)
- `npm run build` (passed; Vite retained the existing large-chunk warning)
- `git diff --check` (passed)
- The package currently defines no ESLint, Stylelint, or style-audit script, so none was available to execute for this checkpoint.
- Local Vite page loaded successfully at `http://127.0.0.1:4175/assets/library`; no real delete request was issued during UI verification.

## Recommended next task

Define and execute a scoped style consolidation plan: split `components.css` by domain, move reusable values to semantic tokens, and document the intended cascade/layer order before changing visual behavior. The previously identified SSOT/API extension for readable permanent-delete blocking references remains outstanding.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
