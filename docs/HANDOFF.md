# Handoff

## Current Goal And Status

- Goal: 修复 AppStudio 点击创建并提交后出现黑屏的问题。
- Status: 已完成；创建成功后详情页可按 `spec-v1.15.1` 的最小应用与单 workspace 响应渲染。
- Scope: AppStudio 创建后列表/详情渲染、应用 workspace 客户端契约与直接测试；未迁移无关 AppStudio 模型。

## Work Completed In This Session

- 已核对 `ssot` pin 与根 `SSOT_VERSION` 均为 `2d15f36c8c911373034b04d7861e8add5e54f48a` / `spec-v1.15.1`。
- 已核对 `spec-v1.15.1` 的 AppStudio 创建请求只接受 `name` 和可选 `description`。
- 已定位当前创建链路：`AppCreateDialog` 创建成功后将响应直接交给 `AppStudioOverview.onCreated`，随后导航到 `/studio/appstudio/:id`。
- 已发现现有创建测试只断言 API 入参，不渲染目标详情路由，因此无法捕获创建后黑屏。
- 已确认黑屏的契约原因：页面仍强制读取已从 `StudioApplication` 移除的 `default_workspace`、`technology_profile`、`runtime_profile` 等字段。
- 已确认 `GET /studio-applications/{studio_application_id}/workspaces` 在 `spec-v1.15.1` 返回单个 `StudioWorkspace`，当前页面却按分页响应调用 `.items.find(...)`。
- 浏览器实际服务会重定向登录且当前无可用凭据；匿名 mock 服务没有 AppStudio 权限，无法完成真实创建链路复现。另起 Vite 服务受系统文件监听器上限阻塞，未改动现有服务。
- 已将 `StudioApplication` 和 `StudioWorkspace` 的直接使用字段同步到发布契约，并将 workspace client 改为 `get_studio_application_workspace` 单对象响应。
- 已移除列表、详情、Infrastructure 指标和 Agent workspace 选择器对旧 AppStudio 关联字段的强制读取。
- 已补充创建后路由回归测试：创建接口返回最小应用结构，随后真实挂载详情页并读取单 workspace 响应。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`。
- Modified: `web/src/shared/api/generated/appstudio-client.ts`。
- Modified: `web/src/components/ui/studio-domains.tsx`。
- Modified: `web/src/components/ui/studio-domains.test.tsx`。

## Key Decisions

- 创建入口只依赖 SSOT 已 release 的 `name/description` 合同；不再依赖模板发现接口或 `template_id`。
- 应用详情通过 `workspace_id` 关联 workspace；`GET /studio-applications/{id}/workspaces` 按单对象处理，不保留分页兼容分支。
- 新 SSOT 的其他 AppStudio S2 模型与现有生成 client 仍有不兼容，本次仅迁移黑屏链路直接依赖的模型和函数。

## API, Schema, Dependency, And Configuration Changes

- AppStudio `StudioApplicationCreateRequest` 从 `name`、`description`、`template_id`、`technology_stack` 收敛为 `name`、`description`；Web 创建请求已同步。
- `StudioApplication` 直接消费字段收敛为 `id/name/description/status/workspace_id/current_version_id/created_at/updated_at`。
- `list_studio_workspaces` / `StudioWorkspaceListResponse` 已替换为 `get_studio_application_workspace` / `StudioWorkspace`。
- 无依赖或配置变更。

## Verification Performed And Remaining Checks

- Remaining: 真实浏览器创建链路因登录凭据不可用而无法验证。

- 已通过 `git -C ssot rev-parse HEAD`、`git describe --tags --exact-match` 核对目标 commit/tag。
- 已通过定向 `rg` 和 `sed` 核对 AppStudio 产品规范、Context 和 OpenAPI。
- Passed: `cd web && npm test -- --run src/components/ui/studio-domains.test.tsx`（1 file / 3 tests），其中创建测试会挂载新应用详情路由。
- Passed: `cd web && npm run typecheck`（首次发现可选 `description` 表单默认值问题，修复后首次重试通过）。
- Passed: `git diff --check`。

## Outstanding Tasks

- 无代码待办。
- 有登录凭据时可补一次真实浏览器创建烟测。

## Known Issues And Risks

- 当前生成的 AppStudio client 整体仍混有旧契约模型；本任务只迁移黑屏链路直接使用的 `StudioApplication`、`StudioWorkspace` 与应用 workspace 接口，其他模型需另行规划。
- 真实浏览器链路未验证：本地服务需要登录，且系统文件监听器额度已满。

## Exact Recommended Next Step

使用有 AppStudio 权限的账号执行一次真实创建烟测；若页面正常，提交当前四个修改文件，不重复本次契约迁移。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
