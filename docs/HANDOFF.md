# Handoff

## Current Goal And Status

- Goal: fix locale-aware login failure messages in the Identity login page.
- Status: complete. Login API errors now use the current locale's server-projected message.
- SSOT: `spec-v1.11.0`, submodule commit `926813505ce320f1450db2caf1e8f1ba3e258118`; `SSOT_VERSION` matches the submodule.

## Current In-Progress Work

- None for the requested login localization scope.
- Last successful action: full test, lint, build, i18n, list-contract, and diff verification passed.

## Work Completed In This Session

- Read the required SSOT workflow and `web/AGENTS.md`, plus the OmniMAM design-system and browser verification instructions.
- Confirmed the remote `spec-v1.11.0` release is formal implementation basis for `identity` and `platform-management`, including S1/S2/API/permission/error contracts.
- Audited `demo/iam.html` and `demo/platform.html` as visual references and identified demo-only capabilities that conflict with v1.11.0 scope.
- Pinned the `ssot` submodule and `SSOT_VERSION` to `spec-v1.11.0`.
- Added generated Identity and Platform Management clients from the v1.11.0 OpenAPI contracts, plus reproducible generation scripts.
- Added token session storage and Bearer injection to the shared API client; migrated the shell bootstrap from the legacy `/me` shape to Identity `/iam/auth/me` plus `/iam/auth/permissions`.
- Added the demo-derived login/register page with first-login redirect to profile/password change.
- Added Identity routes for users, groups, roles, permission catalog, service accounts, sessions, and profile; actions use released Identity operation IDs and permission codes.
- Added Platform Management routes for overview, auth config, audit logs/details, and the four released placeholder routes; excluded v1.11.0-deferred credential CRUD, cross-domain metrics, maintenance actions, and PAT UI.
- Migrated `/task-center/schedules` in `web/src/pages/TaskCenter.tsx` to `ListPage`, `ListToolbar`, `ListSearch`, `ListFilterBar`, `DataTable`, `ListPagination`, and shared Loading/Empty/Error states.
- Preserved server-side `keyword`, `status`, `execution_mode`, `page_num`, and `page_size` query behavior. URL/API pagination remains 0-based and visible page input remains 1-based.
- Preserved Schedule permissions and operations: run, pause, resume, delete, and system RECONCILE parameter editing. No batch action, API, field, state, permission, or error code was added.
- Added optional `rowActionVisibleCount` to `DataTable` so dense Schedule actions keep stable `58px` rows while overflow actions remain available.
- Updated Schedule regression tests for the shared table and row actions.
- Marked the Group/DAG `resourceTable` and `resourceRow` CSS as `LEGACY` during migration, then removed those selectors after the references were gone; Schedule, Group, and DAG no longer use the old list shell.
- Updated `docs/frontend-ui-migration-plan.md` and this handoff.
- Renamed the Schedule RECONCILE row action label from “编辑运行参数” to “编辑” in both locales; behavior is unchanged.
- Confirmed the Group/DAG list scope: server-side keyword/status filters, 0-based URL/API pagination, localized names, progress/created-time display, and existing cancel/retry permissions remain unchanged.
- Migrated `/task-center/groups` and `/task-center/dags` to the shared List System with standard filters, pagination, loading/empty/error states, localized names, sequence columns, progress/created time, and text row actions.
- Removed the now-unused `resourceTable`, `resourceRow`, and list-only `actions` CSS after reference search; retained detail-page table styles and DAG structure warning styles.
- Migrated `/applications/engines` from the legacy `EngineInstanceTable` list shell to `ListPage`, shared toolbar/search/filter controls, `DataTable`, shared row actions, shared loading/empty/error states, and `ListPagination`.
- Preserved engine type/health filters, server-side keyword and pagination parameters, row navigation, object_info actions, enable/disable, edit, health check, delete, permissions, and API contracts.
- Added focused Application Platform engine list tests covering standard table rendering, filters, 0-based pagination, loading/empty/error states, row navigation, and permission-gated actions.
- Marked the retained engine selector table CSS as `LEGACY`; the migrated main list no longer consumes those selectors.
- Renamed the engine object_info row action to “同步目录” / “Sync catalog”; the click handler remains `viewObjectInfo` and no API behavior changes.
- Migrated the Provider Capability and Workflow lists; detail pages and workflow run tables remain outside this list scope.
- Migrated `/applications/provider-capabilities` and `/applications/workflows` to shared `ListPage`, toolbar/search/filter controls, `DataTable`, standard states, and `ListPagination`.
- Added focused Provider Capability and Workflow list tests covering shared table structure, API parameters, filters, pagination contract, row navigation, empty state, and read permission gating.
- Removed the now-unused legacy workflow and provider capability catalog list CSS after reference search; retained detail-page, workflow-run, and selector styles.
- Migrated the Application Platform Template list; template detail and version tables remain outside this list scope.
- Migrated `/applications/templates` to shared `ListPage`, toolbar/search controls, `DataTable`, standard states, and `ListPagination`; template creation and row/detail navigation behavior remain unchanged.
- Added template list regression coverage to `ApplicationPlatform.test.tsx`.
- Audited both Legacy CSS files and removed confirmed-unused DAG/old workflow list, asset row/preview, Application mapping/preview, Provider technical detail, Canvas/card/metric, historical task-detail metric/attempt, resource-picker, standalone utility, and AI Chat rules.
- Preserved dynamic class names, third-party selectors, current detail-page styles, parameter/selector dialogs, shared modal/list styles, and compatibility rules still consumed by source.
- Final Legacy CSS size is 4,544 lines for `components.css` and 622 lines for `ai-chat.css` (5,166 total); the removed candidates have no remaining Legacy/source references.
- Fixed the login page responsive composition: desktop brand stage no longer forces viewport overflow, and the 390px mobile brand stage keeps the hero description clear of the node flow.
- Added `logoutCurrentSession` as the shared wrapper for released `logout_current_session`, and added a sidebar user DropdownMenu with profile navigation and current-device logout.
- Logout always clears both browser storage locations and redirects to `/login` after the API attempt, including expired-session and unavailable-backend cases.
- Added `web/src/shared/api/platform.test.ts` to verify the logout endpoint and Bearer access-token propagation.
- Identified the login error regression: `LoginPage.errorMessage` used `error.message`, while `ApiError.messages` contains the locale-specific server messages.
- Updated `LoginPage` to resolve request errors through `getLocalizedErrorMessage` and preserve generated `ErrorResponse` objects in `unwrapAuth`.
- Added `LoginPage.test.tsx` covering invalid-credentials rendering in both `zh-CN` and `en-US`.

## Files Modified

- `SSOT_VERSION`
- `ssot` (submodule pin)
- `web/package.json`
- `web/scripts/generate-identity-client.mjs`
- `web/scripts/generate-platform-management-client.mjs`
- `web/src/App.tsx`
- `web/src/pages/LoginPage.tsx`
- `web/src/pages/LoginPage.test.tsx`
- `web/src/pages/LoginPage.module.css`
- `web/src/pages/IdentityManagement.tsx`
- `web/src/pages/IdentityManagement.module.css`
- `web/src/pages/PlatformManagement.tsx`
- `web/src/pages/PlatformManagement.module.css`
- `web/src/shared/auth/session.ts`
- `web/src/shared/api/client.ts`
- `web/src/shared/api/platform.ts`
- `web/src/shared/api/platform.test.ts`
- `web/src/shared/api/generated/identity-client.ts`
- `web/src/shared/api/generated/platform-management-client.ts`
- `web/src/shared/index.ts`
- `web/src/i18n/index.ts`
- `web/src/i18n/types.ts`
- `web/src/i18n/locales/zh-CN/common.json`
- `web/src/i18n/locales/en-US/common.json`
- `web/src/i18n/locales/zh-CN/identity.json`
- `web/src/i18n/locales/en-US/identity.json`
- `web/src/i18n/locales/zh-CN/platform-management.json`
- `web/src/i18n/locales/en-US/platform-management.json`

- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/ApplicationPlatform.test.tsx`
- `web/src/pages/ProviderCapabilities.tsx`
- `web/src/pages/ApplicationWorkflows.tsx`
- `web/src/pages/ProviderCapabilities.test.tsx`
- `web/src/pages/ApplicationWorkflows.test.tsx`
- `web/src/pages/ApplicationPlatform.test.tsx`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/src/i18n/locales/zh-CN/task-center.json`
- `web/src/i18n/locales/en-US/task-center.json`
- `web/src/pages/TaskCenter.module.css`
- `web/src/components/ui/list-system/DataTable.tsx`
- `web/src/styles/legacy/components.css`
- `web/src/styles/legacy/ai-chat.css`
- `docs/frontend-ui-migration-plan.md`
- `docs/HANDOFF.md`

Existing unrelated dirty changes in `ssot`, `SSOT_VERSION`, `demo/`, and `web/tsconfig.tsbuildinfo` remain user-owned and were not reverted.

## Key Decisions

- Schedule filters remain server-side according to the released `list_task_schedules` contract.
- Schedule rows have no selection column or synthetic batch operation because no released batch Schedule API exists.
- Schedule actions use one visible primary action plus the shared overflow menu to avoid row-height expansion.
- Group/DAG lists use no selection column because the released contract has no batch operation; cancel and retry remain individual actions.

## API, Schema, And Configuration

- No API path, request/response field, schema, permission, error code, dependency, or runtime configuration changed.
- Added only generated frontend clients for released v1.11.0 Identity and Platform Management contracts; no new API, field, permission, error code, business state, or backend configuration was introduced.
- The frontend stores the released `access_token` / `refresh_token` pair in session or local storage according to the explicit “keep signed in” choice and sends the access token as a Bearer header.
- The authenticated shell uses only the released current-device logout operation; it does not add a new API, field, permission, or all-device logout behavior.
- The only shared UI API change is the optional `DataTable.rowActionVisibleCount` prop.
- Engine migration is intended to be a UI composition change only; the existing generated client calls and engine fields remain authoritative.
- No new API, field, permission, state, error code, dependency, or runtime configuration was introduced.
- The “同步目录” label is a presentation change only; it does not turn the existing view action into a refresh/sync API call.
- Provider Capability, Workflow, and Template changes are intended as list composition changes only; generated API client calls and business permissions remain authoritative.

## Verification

- `npm run typecheck` passed.
- `npm run check:i18n` passed for 10 namespaces and 2 locales.

- Focused: `npx vitest run src/pages/TaskCenter.test.tsx` passed, 1 file / 10 tests for Task Center lists and actions.
- Previous Task Center/Engine full verification: `npm test -- --run` passed, 72 files / 310 tests.
- Full `npm run lint`, `npm run build`, `npm run check:i18n`, and `git diff --check` passed. List Table contract check passed for 173 source files and 1 built CSS file.
- Browser: `/task-center/schedules` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, table overflow stayed inside the table viewport, rows were `58px`, search/filter controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- Browser: `/task-center/groups` and `/task-center/dags` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, `list-shell` count was `0`, table overflow stayed inside the table viewport, search/filter controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- Known build warning: existing large chunk warning remains.
- Focused engine verification: `npm test -- --run src/pages/ApplicationPlatform.test.tsx` passed, 1 file / 6 tests; `npm run typecheck` passed.
- Browser: `/applications/engines` passed at `1280 × 720`, default desktop width, and `390 × 844`; document overflow was `0`, `list-shell` count was `0`, table overflow stayed inside the table viewport, search/filter controls did not overlap, and no application error logs were present. The only browser warnings were the existing Electron CSP warning. Temporary viewport override was reset.
- Copy follow-up verification: `npm test -- --run src/pages/ApplicationPlatform.test.tsx`, `npm run check:i18n`, and `git diff --check` passed; browser confirmed the Chinese action label “同步目录”.
- Focused Provider Capability/Workflow verification: `npm test -- --run src/pages/ProviderCapabilities.test.tsx src/pages/ApplicationWorkflows.test.tsx` passed, 2 files / 4 tests; `npm run typecheck` passed.
- Focused Template verification: `npm test -- --run src/pages/ApplicationPlatform.test.tsx` passed, 1 file / 8 tests; `npm run typecheck` passed.
- Full verification: `npm test -- --run` passed, 74 files / 314 tests; `npm run lint`, `npm run build`, `npm run check:i18n`, and `git diff --check` passed. List Table contract check passed for 175 source files and 1 built CSS file. Existing large chunk warning remains.
- Browser: `/applications/provider-capabilities` and `/applications/workflows` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, `list-shell` count was `0`, table overflow stayed inside the table viewport, search/filter controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- Browser: `/applications/templates` passed at `1280 × 720` and `390 × 844`; document overflow was `0`, `list-shell` count was `0`, table overflow stayed inside the table viewport, search/action controls did not overlap, and browser error logs were empty. Temporary viewport override was reset.
- CSS cleanup verification: full `npm test -- --run` passed, 74 files / 316 tests; `npm run lint` passed including style governance and style audit; `npm run build` passed with the existing large chunk warning; `npm run check:i18n`, `npm run check:list-table-contract`, `npm run typecheck`, and `git diff --check` passed.
- Browser after final cleanup: `/applications/templates` passed at default size, `1280 × 720`, and `390 × 844`; document overflow was `0`, `list-shell` count was `0`, mobile table overflow remained contained within the table viewport, alerts were empty, and browser error logs were empty. Temporary viewport override was reset.
- Browser: `/login` matched the demo-derived composition at `1280 × 720` and `390 × 844`; after the responsive fix, desktop and mobile horizontal overflow were `0`, desktop document height matched the viewport, and mobile hero/node overlap was `0`.
- Browser: login/register tab switching worked; the register form exposed the expected five inputs and terms checkbox with `0` horizontal overflow at `390 × 844`. Unauthenticated `/identity/users` and `/platform/overview` redirected to `/login?next=...`.
- Post-fix full verification: `npm test -- --run` passed, 74 files / 316 tests; `npm run lint`, `npm run build`, `npm run check:i18n`, `npm run check:list-table-contract`, and `git diff --check` passed. Existing large chunk warning remains.
- Final browser cleanup: temporary viewport override was reset; default viewport was `1280 × 720`, document overflow was `0`, and no application errors were logged. Existing React Router future-flag and Electron CSP warnings remain.
- Logout verification: `npm test -- --run` passed 75 files / 317 tests; focused API test confirmed `POST /api/v1/iam/auth/logout` and the Bearer header. Browser route protection previously confirmed unauthenticated `/identity/profile` redirects to `/login?next=...` with zero horizontal overflow. A post-build authenticated-state browser recheck could not attach after the dev server cleared its tab, so menu click behavior remains covered by the implementation and API test rather than a final authenticated browser session.
- Login localization verification: focused login/i18n tests passed 2 files / 10 tests; full `npm test -- --run` passed 76 files / 319 tests; `npm run typecheck`, `npm run lint`, `npm run build`, `npm run check:i18n`, `npm run check:list-table-contract`, and `git diff --check` passed. Existing large chunk warning remains.

## Outstanding Tasks

- None for the requested login localization scope.

## Known Risks

- Unmigrated pages still depend on `list.tsx` and other Legacy compatibility selectors. Do not delete shared selectors without a new reference search.
- The worktree contains unrelated user changes listed above.
- The backend may not expose the v1.11.0 endpoints in the local dev environment; the frontend should show the contract-driven error state rather than mock business data.
- Logout API failure can leave server-side session state active; the client must still clear browser credentials and redirect to prevent continued local use.
- The local environment did not provide an authenticated backend/browser session for final visual clicking of the user menu; verify that flow against a v1.11.0 backend when available.
- Login localization depends on the backend returning the released `messages` map; the fallback still displays the server detail/message when that map is absent.

## Recommended Next Step

When a v1.11.0 backend is available, submit invalid credentials in both supported locales and confirm the server-projected error message matches the selected locale.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
