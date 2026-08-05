# Handoff

## Current Goal And Status

- Goal: 将 `ssot` submodule 从 `spec-v1.16.0` 更新到 `spec-v1.17.0`，并按用户后续明确范围修改 Web。
- Status: 已完成；SSOT pin、Web User Model 契约迁移、目标验证与残留清理均已完成，变更已纳入本文件所在提交。
- Scope: 仅读取 SSOT 升级工作流、版本文件、目标 release 直接变更，以及后续用户指定模块的源码和直接测试。

## Work Completed In This Session

- 已读取 `skills/ssot-product-workflow/SKILL.md` 和 `web/AGENTS.md` 的强制规则。
- 已确认任务开始时工作区干净。
- 已确认当前 submodule 为 `7c4ef77766aecf8b092161a879c905085a4bf7da` (`spec-v1.16.0`)。
- 已确认 `SSOT_VERSION` 与当前 submodule commit/tag 一致。
- 已将 `ssot` 更新到 `bb3a0e8ff182c740f8d08e46613a6876a8e2aa86` (`spec-v1.17.0`)。
- 已同步更新 `SSOT_VERSION` 的 commit、tag、日期和 release note。
- 已以 `ssot/RELEASE.md` 为入口确认最小 Web 迁移范围：旧 Model Management canonical API 无兼容期切换到 User Model。
- 已新增并生成 `user-model-client.ts`，删除旧 Model Management generator/client，并重生成 AI Chat client。
- 已将 Provider、Provider Model、Default Model 和 Model Options API 切换到 `/api/v1/user-model/`，删除 legacy fallback。
- 已按 SSOT 区分 `feature_labels` 可写字段与 Gateway 只读能力、流式和可执行状态字段。
- 已将 Provider Type 改为目录 API 驱动，并将新增 Provider 表单接入 React Hook Form、Zod 与既有 shadcn 控件。
- 已将导航和 i18n namespace 从 Model Management 更新为 User Model，保留现有 Web 路由 `/providers`。
- 已新增 User Model API 聚焦测试，覆盖 canonical 路径、模型更新 payload 和失败不回退行为。
- 已通过目标 API 测试、i18n 检查和 TypeScript 构建检查。
- 已扫描本次迁移涉及的 Web 源码并清除最后一处 Model Management 旧名称注释。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`
- Modified: `ssot` (submodule pin)
- Modified: `SSOT_VERSION`
- Modified: `web/package.json`
- Modified: `web/src/App.tsx`
- Modified: `web/src/i18n/index.ts`
- Modified: `web/src/i18n/types.ts`
- Modified: `web/src/i18n/locales/en-US/common.json`
- Modified: `web/src/i18n/locales/zh-CN/common.json`
- Modified: `web/src/pages/Providers.tsx`
- Modified: `web/src/shared/api/ai-chat-compat.ts`
- Modified: `web/src/shared/api/generated/ai-chat-client.ts`
- Modified: `web/src/shared/api/platform.ts`
- Modified: `web/src/shared/api/platform.test.ts`
- Modified: `web/src/shared/api/types.ts`
- Modified: `web/src/styles/tokens.css`
- Modified: `web/tsconfig.tsbuildinfo`（TypeScript build metadata）
- Added: `web/scripts/generate-user-model-client.mjs`
- Added: `web/src/i18n/locales/en-US/user-model.json`
- Added: `web/src/i18n/locales/zh-CN/user-model.json`
- Added: `web/src/shared/api/generated/user-model-client.ts`
- Removed: `web/scripts/generate-model-management-client.mjs`
- Removed: `web/src/i18n/locales/en-US/model-management.json`
- Removed: `web/src/i18n/locales/zh-CN/model-management.json`
- Removed: `web/src/shared/api/generated/model-management-client.ts`

## Key Architectural Or Design Decisions

- SSOT 必须 pin 到明确 release tag/commit，不追踪 `main`。
- 仅按 release implementation gate 修改 User Model 直接消费者；不扩展 Agent、AppStudio 或其他跨域行为。
- 旧 `/model-providers`、`/provider-models`、`/default-models`、`/model-options` 与 Web legacy fallback 不保留。

## API, Schema, Dependency, Or Configuration Changes

- SSOT pin 更新至 `spec-v1.17.0`。
- User Model canonical base 已切换到 `/api/v1/user-model/`，不再保留旧路径兼容。
- AI Chat 模型选项查询已使用 `capability_definition_id`。
- 未新增依赖；仅更新 client generation script 配置。

## Verification Performed And Remaining Checks

- Passed: `git status --short`（任务开始时无改动）。
- Passed: 当前 `SSOT_VERSION.commit`、tag 与 `ssot` submodule 一致。
- Passed: `cd web && npx vitest run src/shared/api/platform.test.ts`（1 file, 5 tests）。
- Passed: `cd web && npm run check:i18n`（13 namespaces, 2 locales）。
- Passed: `cd web && npx tsc -b --pretty false`。
- Passed: retired name/path scan；`web/src`、`web/scripts`、`web/package.json` 中无旧 domain 名称或 API 路径残留。
- Passed: `git diff --check`。
- Remaining: 无。

## Outstanding Tasks

- 无。

## Known Issues And Risks

- 当前 Provider 页面仍有 legacy UI 结构；本任务只做 v1.17.0 契约迁移，不扩大为整页 UI 重构。

## Exact Recommended Next Step

Push the current branch or open a pull request when ready; do not repeat the completed migration or target checks.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
