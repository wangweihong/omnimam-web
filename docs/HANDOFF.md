# Handoff

## Current Goal And Status

- Goal: implement the confirmed `spec-v1.22.0` code repository management UI under Platform Management, using `docs/demos/spec-v1.22.0-gitlab.html` as the visual source of truth.
- Status: implementation and browser verification are complete. Production build passes. Two corrected targeted test files were not rerun after reaching the task retry limit; see Verification.
- SSOT: `spec-v1.22.0` at `edcdbcebf8daecec8eaefd129338e829512b00fe`; `ssot` and `SSOT_VERSION` match.

## Work Completed In This Session

- Updated the `ssot` submodule and `SSOT_VERSION` from `spec-v1.21.0` to released `spec-v1.22.0`.
- Added the generated GitLab API client and its generator script/package command.
- Added one Platform Management navigation entry named `代码仓库`; no separate Project entry and no user-facing `GitLab 服务` label exist.
- Added `/platform/code-repositories` for repository management and `/platform/code-repositories/:repositoryId` for the selected repository's projects.
- Implemented repository list/search/status filter/pagination, create, edit, connection test, and guarded delete.
- Implemented repository-row navigation to project list/search/pagination, READY-only project creation, external GitLab open, and guarded delete.
- Implemented permission gates for `gitlab.server.read/manage` and `gitlab.project.read/manage`.
- Implemented credential write-only behavior: PAT is accepted in create/update forms, never read from responses, and is not prefilled on edit.
- Added Chinese and English GitLab localization, query keys, exports, CSS Module styling, and targeted tests.
- Kept the approved standalone HTML Demo and added formal implementation screenshots under `docs/demos/`.

## Current In-Progress Work

- None.

## Files Added, Modified, Renamed, Or Removed

- Modified: `SSOT_VERSION`, `ssot`, `web/package.json`, `web/src/App.tsx`, `web/src/App.test.tsx`, `web/src/components/ui/index.ts`, `web/src/i18n/index.ts`, `web/src/i18n/types.ts`, common locale files, `web/src/shared/index.ts`, and `web/src/shared/query-keys.ts`.
- Added: `web/scripts/generate-gitlab-client.mjs` and `web/src/shared/api/generated/gitlab-client.ts`.
- Added: `web/src/components/ui/gitlab-domain-pages.tsx`, `gitlab-domain-pages.module.css`, and `gitlab-domain-pages.test.tsx`.
- Added: `web/src/i18n/locales/zh-CN/gitlab.json` and `web/src/i18n/locales/en-US/gitlab.json`.
- Added/updated: `docs/demos/spec-v1.22.0-gitlab*.html/png` visual reference and browser screenshots.

## Key Architectural Or Design Decisions

- The HTML Demo controls layout and navigation; released GitLab S1/S2 controls business behavior, permissions, request fields, states, and errors.
- GitLab remains an independent domain. Platform Management is only its navigation location; the platform-management API contract was not changed.
- Repository projects are a detail route reached by clicking a repository row, not a separate navigation module or repeated content tab.
- Repository list access requires `gitlab.server.read`; project detail additionally requires `gitlab.project.read`. Mutations use their corresponding manage permissions.
- Only a READY repository can expose the create-project action as enabled.

## API, Schema, Dependency, Or Configuration Changes

- Added generated calls for GitLabServer list/create/get/update/delete/test and GitLabProject list/create/get/delete from the released OpenAPI.
- Added `generate:gitlab-client` and included it in `generate:clients`.
- Added no runtime dependency, private API field, schema, error code, permission code, or business state.

## Verification Performed And Remaining Checks

- Passed: `npm run typecheck -- --pretty false`.
- Passed: `npx stylelint src/components/ui/gitlab-domain-pages.module.css`.
- Passed: `npm run check:i18n` for 14 namespaces and 2 locales.
- Passed: `npm run build`, including Vite production build and list-table contract check.
- Passed: task-file `git diff --check` before the final handoff refresh.
- Browser QA passed on `http://localhost:4174/platform/code-repositories` with intercepted released-contract responses: repository list, row-to-detail navigation, project list, no separate Project nav, no `GitLab 服务` text, and no desktop horizontal overflow.
- Dialog QA passed at `1440x900` and `390x844`; dialog widths were approximately 730px and 344px with no document overflow.
- `gitlab-domain-pages.test.tsx`: first run had two test-environment/assertion failures; second run had two remaining timing/label matcher failures. Both assertions were corrected, but the file was not rerun because the task permits at most two retries of the same failing test.
- `App.test.tsx`: two runs each had one navigation-query assertion failure. The final assertion now targets the actual `aria-label=主导航` and checks the `领域导航` section, but the file was not rerun because the retry limit was reached.

## Outstanding Tasks

- In a fresh verification task, run `npm test -- src/components/ui/gitlab-domain-pages.test.tsx` and `npm test -- src/App.test.tsx` once to confirm the corrected assertions.

## Known Issues And Risks

- The backend/server implementation for `spec-v1.22.0` must be available for live non-intercepted GitLab API verification.
- The corrected targeted tests have strong build/type/browser coverage but do not yet have a final green rerun due to the explicit retry cap.
- Existing unrelated worktree changes must not be reverted.

## Exact Recommended Next Step

Run the two corrected targeted test files in a fresh task. If green, perform an authenticated live check against a server implementing `spec-v1.22.0`; do not repeat the completed Web implementation.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
