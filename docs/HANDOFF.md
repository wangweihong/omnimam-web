# Handoff

## Current Goal And Status

- Goal: 分析 `docs/real-user-test-2026-08-05.md` 的 `BUG-001` 至 `BUG-014`，直接修复确认属于 Web 前端的问题，并只验证目标模块。
- Status: 本轮前端分析、最小修复、目标测试、Web 包类型检查和文档更新均已完成。后端/运行环境责任项保留待后续处理与复测。
- Scope: 仅读取任务指定的报告、直接引用的 release SSOT、目标 Web 源码及其直接相关测试；未扫描历史版本、归档、生成产物或无关模块。

## Work Completed In This Session

- 已读取并遵循 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md`、根 `AGENTS.md` 和 OmniMAM design system skill。
- 已确认 `ssot` commit `bb3a0e8ff182c740f8d08e46613a6876a8e2aa86`、tag `spec-v1.17.0` 与 `SSOT_VERSION` 一致。
- `BUG-001/002`: `/providers` 改用 `MODEL_CONFIG_READ` / `MODEL_CONFIG_WRITE`；默认模型缺失仅在 `ApiError.code === "ERR_DEFAULT_MODEL_MISSING"` 时映射为空配置，其他错误继续抛出。
- `BUG-003`: 删除只显示成功 toast、没有实际菜单或创建能力的全局“新建”按钮及废弃中英文文案。
- `BUG-005`: 补充权限目录 keyword 请求测试；结合已有审计日志请求测试，确认前端会提交搜索参数，未修改后端过滤问题。
- `BUG-006`: 为 `service-accounts`、`registration-applications` 增加 camelCase i18n key 映射，并让 Identity 工作区标题显式使用 `identity` namespace。
- `BUG-009/011`: 确认 AppStudio 生命周期区已实现 Source、Preview、Version、Build、RuntimeConfig、Release 和 Runtime；将该 `<details>` 默认展开，未伪造后端数据或成功状态。
- `BUG-013`: 将注册说明改为由当前注册策略决定后续流程，不再固定承诺管理员审批。
- `BUG-014`: 为平台概览、认证配置和审计日志路由补充与侧栏一致的权限守卫，无权限时重定向 Dashboard。
- 已在 `docs/real-user-test-2026-08-05.md` 增加逐项归因与处理结果，保留原始真实用户测试现场状态。
- 已在提交前移除测试报告中的管理员口令明文，仅保留“管理员测试账号”的验证描述。
- `BUG-004/005/007/008/010/012` 当前证据分别指向 runtime/后端过滤/审计上下文/部署元数据/Agent 任务链路/应用模板数据，不扩大为前端改动。

## Current In-Progress Work

- None for the current frontend task.
- Last successful action: `npm run typecheck`、受测试类型修正影响的 17 项定向测试和 `git diff --check` 全部通过；已清理由 typecheck 产生的 `tsconfig.tsbuildinfo` 元数据改动。
- Exact next step: 后端按 `BUG-004/005/007/008/010/012` 的责任项排查并修复，随后按报告原步骤进行浏览器复测。

## Files Added, Modified, Renamed, Or Removed

- Added: `docs/real-user-test-2026-08-05.md`。
- Modified: `docs/HANDOFF.md`。
- Modified: `web/src/App.tsx`, `web/src/App.test.tsx`。
- Modified: `web/src/shared/api/platform.ts`, `web/src/shared/api/platform.test.ts`。
- Modified: `web/src/components/ui/studio-domains.tsx`, `web/src/components/ui/studio-domains.test.tsx`。
- Modified: `web/src/pages/IdentityManagement.test.tsx`, `web/src/pages/LoginPage.test.tsx`。
- Modified: `web/src/i18n/locales/zh-CN/common.json`, `web/src/i18n/locales/en-US/common.json`。
- Modified: `web/src/i18n/locales/zh-CN/identity.json`, `web/src/i18n/locales/en-US/identity.json`。
- Renamed/removed: none.

## Key Architectural Or Design Decisions

- 不新增业务接口、字段、错误码、权限码或状态；只消费 release SSOT 已定义的 User Model 权限和缺省错误语义。
- 未配置默认模型是合法初始状态，只吞掉明确的 `ERR_DEFAULT_MODEL_MISSING`，不能把网络错误或其他业务错误隐藏为空配置。
- 原始真实用户测试结果保持为现场证据；代码级修复和目标单元测试不改写为完整浏览器闭环通过。
- 对 AppStudio 只修复已有控件的可发现性，不模拟后端尚未生成的源码、构建、发布或 Runtime 数据。

## API, Schema, Dependency, Or Configuration Changes

- API/Schema: 无新增或变更。
- Dependencies: 无变更。
- Configuration: 无变更。
- Web 适配变化: User Model 聚合适配器将 `ERR_DEFAULT_MODEL_MISSING` 转为空 `configs`；其他错误行为保持不变。

## Verification Performed And Remaining Checks

- Passed: 目标测试批次共 41 项，覆盖 App 路由与权限、User Model API、Identity、注册文案和 AppStudio 生命周期区。
- Passed: Identity namespace 最终修复后单独重跑 `src/App.test.tsx`，10/10 通过。
- Passed: `npm run typecheck`。
- Passed: 测试类型兼容调整后重跑 `src/App.test.tsx src/pages/IdentityManagement.test.tsx`，17/17 通过。
- Passed: `git diff --check`。
- Remaining: 无当前前端实现检查；完整浏览器闭环需在部署本次 Web 修改且后端责任项具备复测条件后执行。
- Not performed: 未重新执行 62 项真实浏览器闭环；后端/运行环境问题仍需对应服务修复后复测。

## Outstanding Tasks

- 后端修复 `BUG-004/005/007/008/010/012` 后，从报告中的相同页面和输入复测。
- 在有 Provider 与默认模型配置的环境复测 `BUG-001/002` 的真实 DeepSeek 调用。
- 复测 AppStudio Source、Build、Preview、Release、Runtime 完整链路，确认默认展开之外的后端能力。
- 明确运行环境注册策略；若为审批模式，验证服务端不会在审批前签发有效会话。
- 用无平台权限普通用户浏览器复测 `BUG-014` 的三个直达 URL 均重定向 Dashboard。

## Known Issues And Risks

- 本轮只做目标模块自动化验证；浏览器中的运行数据、权限缓存或服务端版本若未更新，不能据此宣称现场问题全部消失。
- AppStudio 生命周期入口现在默认可见，但真实源码、Build、Preview、Release、Runtime 仍依赖后端数据和任务能力。
- 审计主体 `ANONYMOUS`、平台元数据 `unknown`、搜索不生效、Agent Invocation 不可用及模板来源校验失败均未由前端掩盖。
- `BUG-013` 只修复策略不匹配的固定文案；审批模式下的授权安全仍必须由后端策略验证。

## Exact Recommended Next Step

按 `BUG-004/005/007/008/010/012` 的后端责任项逐一修复服务，再使用 `docs/real-user-test-2026-08-05.md` 的原步骤复测；部署本次 Web 修改后补做 `BUG-001/002/006/009/011/013/014` 的浏览器闭环，不重复已通过的前端目标测试。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
