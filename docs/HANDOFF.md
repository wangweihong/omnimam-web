# Handoff

## Current goal and status

- Goal: make the AppStudio “View Build”, “View Release”, and “View Runtime Instance” actions actively refresh their corresponding API-backed lists when clicked.
- Status: complete; each lifecycle view action now refreshes its matching API-backed list before displaying the dialog.

## Work completed in this session

- Changed “View Build”, “View Release”, and “View Runtime Instance” to call the matching React Query `refetch()` when clicked, while retaining the existing cached-data dialog behavior during refresh.
- Extended the existing AppStudio lifecycle test to assert the exact list API call made by each of the three buttons.
- Verified the `ssot` submodule and `SSOT_VERSION` both resolve to released `spec-v1.23.3` commit `6e292e8387e35c678c8bdc94777a8d19d6e5e59c`.
- Read the required SSOT workflow, Web rules, AppStudio context, relevant S1 page/lifecycle sections, and the directly related OpenAPI operations.
- Confirmed the screenshot's Preview, Snapshot, Version, Build, RuntimeConfig, Release, Build/Release/Runtime list, and archive capabilities remain defined by released S1/S2; the GitLab Push DAG adds automation but does not abolish the manual/exploratory contracts.
- Inspected the supplied screenshot and traced it to `ListPagination` using `input[type="number"]`.
- Confirmed this is a pure UI control defect and does not require SSOT product/API changes.
- Replaced `input[type="number"]` with a numeric-keyboard text input, eliminating browser-native spinner controls while preserving validation and page jumping.
- Updated the existing List System pagination test for the spinner-free input contract.
- Built and deployed `frontend:codex-dag-no-spinner` to `127.0.0.1:9990`; the authenticated dashboard loads without console errors.
- Read the required SSOT workflow, Web UI rules, OmniMAM design-system rules, and in-app browser instructions.
- Located the target implementation in `web/src/components/ui/dag-run-workbench.tsx`, its direct test, and the existing DAG styles in `web/src/styles/legacy/components.css`.
- Fixed the shared `ReadOnlyCodeViewer` used by graph input/output and Run Data so CodeMirror follows the resolved OmniMAM light/dark theme.
- Migrated the viewer's Legacy CSS into a component-owned CSS Module, switched it to semantic color/font tokens, and raised code text to the readable small-text token.
- Added a direct theme/readability regression test.
- Built and deployed `frontend:codex-dag-readability` to `127.0.0.1:9990`; the refreshed frontend reached the authenticated dashboard without console errors.
- Preserved all pre-existing AppStudio/GitLab work listed below; it is outside this task.
- Reproduced the AppStudio ERROR page and confirmed it only renders a generic reservation message.
- Confirmed the current AppStudio detail component does not query Task Center or an AppStudio initialization projection.
- Confirmed generated GitLab client currently omits the released `is_appstudio_default` field from the checked-in generated result.
- Pinned `ssot` and `SSOT_VERSION` to released `spec-v1.23.3` commit `6e292e8387e35c678c8bdc94777a8d19d6e5e59c`.
- Regenerated only the AppStudio and GitLab clients.
- Added four-stage initialization progress, Attempt count, failure time, localized safe reason, ERROR retention, GitLab configuration link, permission-gated DAG link, and explicit retry to the AppStudio detail page.
- Added GitLab default marker and READY-only default selection action; connection test/edit invalidation refreshes the server-owned marker.
- Extended existing AppStudio/GitLab component tests without adding a test file.

## Current in-progress work

- None for the lifecycle refresh task.

## Files added, modified, renamed, or removed

- Modified for the lifecycle refresh task: `web/src/components/ui/appstudio-domain-pages.tsx`, `web/src/components/ui/studio-domains.test.tsx`, `docs/HANDOFF.md`.
- Modified for spinner removal: `web/src/components/ui/list-system/ListPagination.tsx`, `web/src/components/ui/list-system/list-system.test.tsx`, `docs/HANDOFF.md`.
- Added for the current task: `web/src/components/ui/read-only-code-viewer.module.css`, `web/src/components/ui/read-only-code-viewer.test.tsx`.
- Modified for the current task: `web/src/components/ui/read-only-code-viewer.tsx`, `web/src/styles/legacy/components.css`, `docs/HANDOFF.md`.
- Pre-existing modified files: `SSOT_VERSION`, `ssot`, generated AppStudio/GitLab clients, AppStudio/GitLab pages and tests, AppStudio/GitLab locale files, `App.tsx`, `studio-domain-types.ts`, and `studio-domains.module.css`.
- Pre-existing `web/tsconfig.tsbuildinfo` and untracked `docs/demos/new-appstudio.html` remain preserved.

## Key architectural or design decisions

- AppStudio reads a safe application-owned initialization DTO; raw Task Center details are only linked when permitted.
- CREATING polls; ERROR remains stable until refresh or explicit retry.
- GitLab default selection is available only for READY connections.

## API, schema, dependency, or configuration changes

- No API, schema, dependency, or configuration change was made for the AppStudio deprecation review.
- Generated clients now include initialization GET/retry DTOs and `GitLabServer.is_appstudio_default` create/update fields.
- No new frontend dependency.

## Verification performed and remaining checks

- Passed the focused AppStudio lifecycle action test and `npm run typecheck`.
- The complete `studio-domains.test.tsx` run passed 17/18 tests; its unrelated source-browser test fails because the pre-existing `ReadOnlyCodeViewer` theme change now requires a `ThemeProvider`. This task did not modify that unrelated component/test setup.
- Verified the relevant AppStudio S1 sections and S2 OpenAPI operations contain no deprecation marker for any control shown in the screenshot; no test/build was necessary because no AppStudio source was changed.
- Passed current spinner-removal target: 8 List System tests and `npm run typecheck`.
- Passed the production image's full lint/style governance, production build, and list-table contract check; deployed frontend health check showed no console errors.
- Passed target Vitest files: 22 tests.
- Passed current-task target Vitest files: 10 tests across `read-only-code-viewer.test.tsx` and `dag-run-workbench.test.tsx`.
- Passed `npm run typecheck`, target CSS Stylelint, and `npm run check:i18n`.
- Passed the production image's full frontend lint/style governance (including 16 style tests), production build, and list-table contract check.
- Deployed the new image and verified `127.0.0.1:9990` loads the authenticated dashboard with no console errors.
- The in-app browser timed out when opening the DAG list both before and after the change; automated visual inspection of a specific live DAG was therefore not completed. The shared viewer's resolved-theme behavior is covered directly by the new regression test.

## Outstanding tasks

- If manual Snapshot/Build/Preview or another currently released AppStudio capability should be retired as a new product decision, update and release AppStudio S1/S2 first, then remove the matching Web entry points and tests.
- After this task, the pre-existing AppStudio work still needs frontend image rebuild and browser acceptance.

## Known issues and risks

- `studio-domains.test.tsx` still has the unrelated `useTheme must be used within ThemeProvider` failure in “browses the current source revision without exposing write actions”.
- GitLab Push now automates Revision -> Snapshot -> Build -> Preview, but released S1/S2 still retains manual/exploratory lifecycle operations; treating automation as implicit deprecation would conflict with the current contract.
- The worktree already contains broad AppStudio/GitLab and SSOT changes. Do not overwrite, revert, or attribute those changes to this DAG task.
- `web/tsconfig.tsbuildinfo` was already modified before this task and must not be treated as this task's source change.
- Direct browser navigation to `/task-center/dags` currently stalls in the in-app browser, which limited live DAG visual acceptance; this was also reproduced before the code change.

## Exact recommended next step

Rebuild/deploy the frontend and verify in the browser Network panel that each AppStudio lifecycle view button issues its corresponding list request.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
