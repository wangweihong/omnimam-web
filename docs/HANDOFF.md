# Handoff

## Current Goal And Status

- Goal: 分析 `docs/agent-appstudio-real-user-test-2026-08-04.md` 的 A-001 至 A-011；前端问题直接修复，后端/环境问题给出证据化分析。
- Status: 前端实现和代码级验证已完成，当前工作区全部改动已提交；后端运行环境仍阻塞 Agent Runtime、Invocation、AppStudio Preview 和删除生命周期，待环境修复后真实用户复测。
- Scope: 仅使用指定报告与证据、Agent/AppStudio 已发布 SSOT、目标 Web 源码和直接测试；未扫描整个仓库或 SSOT。

## Work Completed In This Session

- A-001：移除导航文案中的 Workspace。
- A-002：Dashboard 直接渲染导航域已翻译的 description，修复含 `/` 的模块 ID 被拼成原始翻译 key。
- A-006：直接测试确认前端提交 `keyword`；未过滤归为后端列表行为。
- A-008/A-009：AppStudio 详情补充 Version、Build、RuntimeConfig、Release 和 Runtime Instance 入口；Snapshot 与 Version 保持契约规定的独立动作。
- A-010：完整创建弹窗标题改为“创建项目”。
- A-004：确认创建 Agent 时原子创建默认 Session 是已发布 S1 的明确要求，不是缺陷。
- A-003/A-005/A-007/A-011：完成容器和日志诊断，确认 Hermes 业务进程与挂载文件存在 UID/权限不一致。
- 已更新真实用户测试报告的逐项归因、状态、阻塞项和最终结论。
- 已按用户要求将源码、测试、报告、截图证据和既有 `tsconfig.tsbuildinfo` 变化纳入同一个 Git 提交。

## Current In-Progress Work

- 无源码实现进行中。
- 环境修复后需要重新部署 Web 并执行 Agent/AppStudio 真实运行闭环。

## Files Added, Modified, Renamed, Or Removed

- Modified: `web/src/App.tsx`
- Modified: `web/src/pages/Dashboard.tsx`
- Modified: `web/src/pages/Dashboard.test.tsx`
- Modified: `web/src/components/ui/studio-domains.tsx`
- Modified: `web/src/components/ui/studio-domains.test.tsx`
- Modified: `web/src/shared/query-keys.ts`
- Modified: `web/src/i18n/locales/zh-CN/common.json`
- Modified: `web/src/i18n/locales/en-US/common.json`
- Modified: `web/src/i18n/locales/zh-CN/appstudio.json`
- Modified: `web/src/i18n/locales/en-US/appstudio.json`
- Modified: `docs/agent-appstudio-real-user-test-2026-08-04.md`
- Modified: `docs/HANDOFF.md`
- Added: `docs/agent-appstudio-real-user-test-2026-08-04.md`
- Added: `docs/other-modules-real-user-test-2026-08-04.md`
- Added: `docs/test-evidence/agent-appstudio-2026-08-04/`
- Added: `docs/test-evidence/canvas-applications-assets-2026-08-04/`
- Modified: `web/tsconfig.tsbuildinfo`（任务开始前已有变化；按用户“提交所有改动”要求一并纳入提交）。

## Key Architectural Or Design Decisions

- Workspace remains backend-only and is not exposed in Web navigation.
- Dashboard descriptions come from the existing domain navigation model, not route-derived translation keys.
- Version is created only from a READY Source Snapshot; Build selects an existing Version and derives its Snapshot ID.
- RuntimeConfig accepts public JSON plus secret/integration references only; secret values are never exposed.
- Release requires a successful Build, a matching Version, and an existing RuntimeConfig for the selected environment.
- Runtime endpoint is an external link only when `display_ref` is HTTP(S); otherwise it is rendered as controlled text.
- No API fields, permission codes, business states, dependencies, or backend contracts were added.

## API, Schema, Dependency, Or Configuration Changes

- Added frontend permission mapping for released `appstudio.runtime_config.manage`.
- Added React Query keys for AppStudio runtime instances and RuntimeConfig.
- Reused generated AppStudio client operations without changing generated contracts.
- No dependency or deployment configuration changes.

## Verification Performed And Remaining Checks

- Passed: `cd web && npx vitest run src/pages/Dashboard.test.tsx src/components/ui/studio-domains.test.tsx` (2 files, 12 tests).
- Passed: `cd web && npm run check:i18n` (13 namespaces, 2 locales).
- Passed: `cd web && npx tsc -b --pretty false`.
- Passed: `git diff --check`.
- Backend diagnostic: `hermes` is running, but processes run as UID/GID `10000`; `/opt/data/kanban.db.init.lock` is UID/GID `1000`, mode `0644`, and logs repeatedly show `PermissionError: [Errno 13]`.
- Remaining: deploy/restart the updated frontend and perform browser retest after the Hermes mount ownership/permissions are corrected.

## Outstanding Tasks

- Correct ownership/permissions for the Hermes `/opt/data` bind mount, especially the stale `kanban.db.init.lock`, without changing Web code.
- Revalidate Agent Runtime start/recover, message Invocation completion, and Agent deletion from `DELETING`.
- Revalidate AppStudio Preview, Snapshot to Version, Build, RuntimeConfig, Release, Runtime Instance, and endpoint access.
- Confirm backend AppStudio list filtering honors `keyword`.

## Known Issues And Risks

- The frontend fixes have not been deployed to the running `9990` container, so browser evidence still shows the pre-fix UI.
- Agent `1dca9028-637d-4644-99ca-4daee44f0801` remained `DELETING` at the last real-user check.
- Runtime/Preview failures may have additional backend causes after the Hermes permission issue is fixed; do not claim the full chain healthy until retested.
- `web/tsconfig.tsbuildinfo` 的变化早于本次修复，已按用户明确要求随全部工作区改动一并提交。

## Exact Recommended Next Step

Have the environment owner fix the Hermes bind-mount ownership so UID/GID `10000` can write `/opt/data/kanban.db.init.lock`, redeploy the frontend, and repeat the Agent/AppStudio checks listed under Outstanding Tasks.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
