# Handoff

## Current Goal And Status

- Goal: 拉取并固定 SSOT `spec-v1.16.0`，同步 `SSOT_VERSION`，并按该 release 对 Web 做最小必要更新。
- Status: 已完成并提交到当前提交；SSOT submodule 与 `SSOT_VERSION` 已固定到 `spec-v1.16.0` / `7c4ef77766aecf8b092161a879c905085a4bf7da`，受影响的 Agent/AppStudio Web 实现已按新契约更新。
- Scope: SSOT release pin、版本记录，以及 v1.16.0 明确影响的目标 Web 模块和直接相关测试；不扫描整个 SSOT 或整个仓库。

## Work Completed In This Session

- 已读取 `skills/ssot-product-workflow/SKILL.md` 和 `web/AGENTS.md`。
- 已检查 `git submodule status ssot`、`SSOT_VERSION`、远端配置和工作区状态。
- 已确认已有未提交文件 `web/tsconfig.tsbuildinfo`，本任务保留不动。
- 已验证远端 annotated tag `spec-v1.16.0` 解引用到 `7c4ef77766aecf8b092161a879c905085a4bf7da`，并将 `ssot` 切换到该 commit。
- 已读取 v1.16.0 release 入口、Global/Context Map 相关内容及 Agent/AppStudio Domain Context。
- 已同步 `SSOT_VERSION` 的 commit、tag、domains 和 release note。
- 已重新生成 v1.16.0 Agent/AppStudio API client。
- 已将 Agent 创建改为选择 active Platform `AgentProfile`，Session 发送改为 `send_agent_message`，Runtime 操作改为 start/suspend/recover/stop。
- 已移除 AppStudio 对公共 Coding Agent 和 Workspace 的反查，Source、Snapshot、Preview 全部按 `studio_application_id` 寻址。
- 已同步 `App.tsx` 权限映射、query keys、中英文文案和直接测试 fixtures。
- 已完成目标 TypeScript、Vitest、i18n、diff 格式和 SSOT pin 一致性验证。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `ssot`、`SSOT_VERSION`、`docs/HANDOFF.md`、Agent/AppStudio generated clients、`web/src/components/ui/studio-domains.tsx`、其直接测试、`web/src/App.tsx`、`web/src/shared/query-keys.ts`、Agent/AppStudio 中英文 locale。
- Existing unrelated change: `web/tsconfig.tsbuildinfo`，保留原状且未纳入本任务说明。

## Key Architectural Or Design Decisions

- SSOT submodule 与 `SSOT_VERSION` 必须同步固定到同一 release commit。
- 只实现 v1.16.0 已 release S1/S2 明确要求的最小 Web 变更，不新增契约或业务状态。
- 新契约没有公开 AppStudio Coding Agent 会话入口或 Agent Runtime 查询接口；Web 不再通过公共 Agent 列表反查 Coding Agent，也不伪造替代接口。
- Workspace 仅保留为后端内部事实，Web 页面、权限映射、查询键和文案中均不再暴露 Workspace。

## API, Schema, Dependency, Or Configuration Changes

- SSOT pin 已更新到 `spec-v1.16.0` / `7c4ef77766aecf8b092161a879c905085a4bf7da`。
- v1.16.0 删除公共 Workspace API/DTO/权限，AppStudio Source/Revision API 改为 `studio_application_id` 寻址。

## Verification Performed And Remaining Checks

- Passed: `git submodule status ssot`、`git -C ssot describe --tags --exact-match HEAD`、`SSOT_VERSION` commit 一致性检查。
- Passed: `cd web && npx tsc -b --pretty false`。
- Passed: `cd web && npx vitest run src/components/ui/studio-domains.test.tsx`（1 file / 4 tests）。
- Passed: `cd web && npm run check:i18n`（13 namespaces / 2 locales）。
- Passed: `git diff --check`。
- 未运行全仓库测试或构建，符合本任务目标模块验证范围。

## Outstanding Tasks

- 无。

## Known Issues And Risks

- `web/tsconfig.tsbuildinfo` 是任务开始前已有修改，不得覆盖或纳入本次变更。
- v1.16.0 的 `RELEASE.md` 已标记 Agent/AppStudio 为 released，但部分 Context 状态段仍写“未 Release 草稿”；Global Context 明确这些状态文字可能滞后且 release 记录权威。实现仍须逐项核对已发布 S1/S2。
- 直接测试使用最小 `scrollIntoView` polyfill 兼容 jsdom，重跑后 4/4 通过；未发现剩余阻塞。

## Exact Recommended Next Step

后续若继续开发，先读取本文件并核对 `git status`，从新的未完成任务开始；不要重复本次 SSOT pin 或 Agent/AppStudio 契约迁移。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
