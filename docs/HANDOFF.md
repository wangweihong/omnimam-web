# Handoff

## Current Goal And Status

- Goal: 调整 Web 主导航：AppStudio 与“智能体”成为一级导航，基础设施移入平台管理。
- Status: 已完成；导航层级、兼容路由、页面标题、国际化文案和回归测试均已更新。
- Scope: App 壳层导航与路由、公共导航文案、直接相关测试；未改变页面业务逻辑、API 或权限码。

## Work Completed In This Session

- 已读取 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md` 的导航规则，并核对 `ssot` pin 与 `SSOT_VERSION` 一致。
- 已移除“生成式应用工作台”导航分组，将 AppStudio 与“智能体”提升为独立一级入口。
- 已将基础设施加入平台管理子导航，新入口为 `/platform/infrastructure`。
- 已保留 `/studio/infrastructure` 到 `/platform/infrastructure` 的兼容重定向。
- 已按新层级调整 Agent、AppStudio 和 Infrastructure 的页面标题。
- 已更新中英文平台管理描述，并将中文导航 `Agent` 重命名为“智能体”。
- 已补充 App 壳层导航回归测试，并为测试渲染器补齐应用实际使用的 QueryClient 上下文。
- 已保留工作区中此前完成的 Agent workspace 归属修改，未覆盖或重构相关代码。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`。
- Modified: `web/src/App.tsx`。
- Modified: `web/src/App.test.tsx`。
- Modified: `web/src/i18n/locales/zh-CN/common.json`。
- Modified: `web/src/i18n/locales/zh-CN/platform-management.json`。
- Modified: `web/src/i18n/locales/en-US/platform-management.json`。
- Pre-existing modified: `web/src/components/ui/studio-domains.tsx`。
- Pre-existing modified: `web/src/components/ui/studio-domains.test.tsx`。
- Pre-existing modified: `web/src/components/ui/studio-domains.module.css`。

## Key Architectural Or Design Decisions

- Agent 与 AppStudio 保留现有 `/studio/agents`、`/studio/appstudio` 页面路由，仅改变导航层级。
- Infrastructure 使用 `/platform/infrastructure` 作为正式导航入口，旧地址保留兼容重定向。
- 平台管理分组权限增加现有 Infrastructure 可见权限的并集；Infrastructure 页面自身权限判断保持不变。
- `/studio` 兼容入口按“智能体、AppStudio、Infrastructure、Dashboard”的可见性顺序跳转。

## API, Schema, Dependency, Or Configuration Changes

- 本次导航任务无 API、Schema、依赖或配置变更。
- 工作区中此前 Agent 创建修改未新增权限码、业务状态或 API 字段。

## Verification Performed And Remaining Checks

- Passed: `cd web && npm test -- --run src/App.test.tsx`（1 file / 3 tests；首次因测试缺少 QueryClient 失败，补齐 Provider 后第一次重试通过）。
- Passed: `cd web && npm run typecheck`。
- Passed: `git diff --check`。
- Passed: `curl http://localhost:5173/` 返回 HTTP `200`；现有 Vite 服务可访问。
- Existing verification for pre-existing Agent workspace changes: `cd web && npm test -- --run src/components/ui/studio-domains.test.tsx`（1 file / 4 tests）、`cd web && npx stylelint src/components/ui/studio-domains.module.css`。
- Remaining: 无必须检查；可使用真实账号登录后补充人工导航烟测。

## Outstanding Tasks

- 无代码待办。

## Known Issues And Risks

- 未使用真实登录账号执行浏览器导航烟测；自动化测试已覆盖一级入口和平台管理中的基础设施入口。
- 发布 S2 的 `AgentCreateRequest` 与当前生成 client 的 workspace 字段仍存在此前记录的契约漂移，本次导航任务未处理。

## Exact Recommended Next Step

审阅并提交当前导航修改以及工作区中已完成的 Agent workspace 修改；不要重复实现导航迁移或 workspace 选择移除。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
