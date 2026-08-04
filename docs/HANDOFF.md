# Handoff

## Current Goal And Status

- Goal: 更新 Web 仓库到 `spec-v1.15.3`，并依据该 release 补全独立 Infrastructure 页面。
- Status: 已完成并提交；`spec-v1.15.3` 已固定，独立 Infrastructure 页面和聚合逻辑清理已完成，提交为 `f77b9a0`（amend 后 hash 可能变化）。
- Scope: Infrastructure SSOT pin、`SSOT_VERSION`、直接相关 API client/类型、页面、文案和测试；不恢复 Agent、AppStudio 或 Task Center 聚合逻辑。

## Work Completed In This Session

- 已读取 `skills/ssot-product-workflow/SKILL.md` 和 `web/AGENTS.md`。
- 已确认远端 annotated tag `spec-v1.15.3` 解引用后指向 `0c93e518f64d11b466e2fef7dae47f20ac3150b0`。
- 已将 `ssot` submodule 固定到 `spec-v1.15.3` / `0c93e518f64d11b466e2fef7dae47f20ac3150b0`。
- 已更新 `SSOT_VERSION`，增加 Infrastructure domain 和 v1.15.3 release 记录。
- 已读取 v1.15.3 的 Infrastructure S1/S2、权限和模块调用边界，确认页面只能使用 Infrastructure 自有 API。
- 已定位旧页面仍调用 Agent Runtime Provider API，并依赖 `agent.runtime_provider.admin`，这是本轮需要清理的聚合残留。
- 已新增 Infrastructure client generator，并从 v1.15.3 OpenAPI 生成 `infrastructure-client.ts`。
- 已新增独立 Infrastructure 页面：Runtime、Node、RuntimeProfile 三个 tab，仅调用 Infrastructure API。
- Runtime 页面已按独立权限提供对账和终态清理；未提供 create/start/stop/cancel 入口。
- 已将导航和路由切换到 `infra.*` 权限，移除 Studio landing 回退、`/studio/infrastructure` 别名及旧 Provider 聚合页面。
- 已更新中英文文案并新增独立页面测试。
- 已通过目标测试、类型检查、样式检查、国际化检查、列表契约检查和生产构建。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `SSOT_VERSION`、`ssot`、`docs/HANDOFF.md`。
- Added: `web/scripts/generate-infrastructure-client.mjs`、`web/src/shared/api/generated/infrastructure-client.ts`、`web/src/components/ui/infrastructure-overview.tsx`、对应 CSS Module 和测试。
- Modified: `web/package.json`、`web/src/App.tsx`、`web/src/shared/query-keys.ts`、UI barrel、Infrastructure locale、`studio-domains.tsx` 及其直接测试。
- Existing unrelated change: `web/tsconfig.tsbuildinfo`，不纳入本次任务。

## Key Architectural Or Design Decisions

- Infrastructure 保持独立一级页面，只呈现 Infrastructure 自有事实和操作。
- 所有 API、字段、权限、错误码和业务状态必须来自已发布的 `spec-v1.15.3`。
- 页面允许 Runtime 查询、对账、终态清理，以及 Node、RuntimeProfile 查询；不提供 create/start/stop/cancel 入口。

## API, Schema, Dependency, Or Configuration Changes

- SSOT pin 已更新到 `spec-v1.15.3` / `0c93e518f64d11b466e2fef7dae47f20ac3150b0`。
- 新增 Infrastructure client 生成脚本并接入 `generate:clients`。
- 页面只调用 `GET /infra/runtimes`、`POST /infra/runtimes/{runtime_id}/reconcile`、`DELETE /infra/runtimes/{runtime_id}`、`GET /infra/nodes` 和 `GET /infra/runtime-profiles`。
- 公共 OpenAPI client generator 已支持带 body 的 DELETE 请求。

## Verification Performed And Remaining Checks

- Passed: 远端 tag 查询、annotated tag commit 确认、submodule 与 `SSOT_VERSION` 一致性检查。
- Passed: Infrastructure/Studio 目标测试（2 files / 7 tests）、App 导航测试（1 file / 3 tests）、`npm run typecheck`、目标 CSS stylelint、`npm run check:i18n`、`npm run check:list-table-contract`、`git diff --check` 和 `npm run build`。
- Build 仅报告已有的大 chunk warning，无构建失败。

## Outstanding Tasks

- 核对暂存区仅包含本任务文件后提交代码。

## Known Issues And Risks

- `web/tsconfig.tsbuildinfo` 是已有未提交生成文件，不能混入本次改动。
- 如 v1.15.3 仍缺少页面所需契约，必须记录阻塞，不得在 Web 层补造接口或业务状态。
- 生产构建存在已有的大 chunk warning，但不影响本次构建通过。

## Exact Recommended Next Step

后续任务开始前先读取本文件和当前提交状态，确认不要重复实现已完成的 Infrastructure 页面。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
