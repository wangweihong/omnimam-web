# Handoff

## Current Goal And Status

- Goal: 参考任务中心的共享列表、CSS Module 和 shadcn 交互模式，迁移用户模型（`Providers`）页面；保持 release SSOT 中的 User Model API、权限、错误码和业务状态不变。
- Current cleanup: 已完成迁移后无引用的 Provider CSS Module 引用和 Provider 专用废弃 token 清理。
- Status: Providers 主体 UI 迁移的目标测试已通过，浏览器视觉验证因 in-app browser 未登录而阻塞；真实用户复测中 RBUG-001/RBUG-002/RBUG-004 已通过，当前后端工作转入 RBUG-005 Artifact/Asset Library 身份注册调查。
- Scope: 只读取 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md` 相关章节、当前 pin/version、目标 `Providers` 源码与直接测试，以及作为实现参照的 `TaskCenter` 页面和共享列表组件。不扫描历史、归档、生成产物或无关模块。

## Work Completed In This Session

- 已读取并遵循 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md`、OmniMAM design system skill 和 browser verification skill。
- 已确认 `ssot` commit `bb3a0e8ff182c740f8d08e46613a6876a8e2aa86`、tag `spec-v1.17.0` 与 `SSOT_VERSION` 一致。
- 已定位用户模型入口 `web/src/pages/Providers.tsx`、局部样式 `Providers.module.css`，以及参照实现 `TaskCenter.tsx` / `TaskCenter.module.css`。
- 已确认这是保持行为等价的前端迁移，不新增或改变接口、字段、错误码、权限码和业务状态。
- 已将供应商和模型管理迁移到共享 `ListPage`、`ListToolbar`、`ListSearch`、`DataTable`、`ListPagination`。
- 已将页面内导航迁移到 shadcn line tabs，并将可见原生表单控件和手写新增/编辑/备注弹窗迁移到仓库 shadcn 组件。
- 已将页面样式收敛到重写后的 `Providers.module.css`，移除旧卡片侧栏、右键菜单和手写弹窗样式。
- 已新增 `Providers.test.tsx`，覆盖共享供应商/模型表格、供应商行切换、Enter 提交搜索、写权限和新增提供商 Dialog。
- 已确认 `Providers.module.css` 现存选择器均有引用；清理了 6 个无引用的旧操作控件/备注弹窗 token，并移除 `Providers.tsx` 中已不存在的 `modelHealthIcon` 类名引用。
- 进入本任务前已有未提交修复：`web/src/shared/api/platform.ts` 将 release SSOT 定义的默认模型缺失数值码 `120600` 和符号码 `ERR_DEFAULT_MODEL_MISSING` 映射为空配置；直接测试已覆盖该行为。
- 已在真实页面验证 RBUG-001/RBUG-002：Provider 类型可加载 `DeepSeek Official API`，真实 Provider、模型同步/检测和 `assistant.default` 保存通过。
- 已在真实页面验证 RBUG-004：空 Revision `0` 快照不再成功，页面显示 `source revision is empty`；数据库没有新增空 `READY` 快照。结果已更新到 `docs/real-user-test-appstudio-agent-2026-08-05.md`。

## Current In-Progress Work

- CSS 引用清理及定向验证已完成。
- Providers 迁移等待 in-app browser 完成登录后进行桌面和窄屏验证；缺陷修复主线已转入服务端 RBUG-005 调查。
- Last successful action: dev server 已在 `http://localhost:5173` 启动，in-app browser 访问 `/providers` 后重定向到 `/login?next=%2Fproviders`。
- Exact next step: 用户在已打开的 in-app browser 登录后，验证 `/providers` 的列表、选择、Dialog 和响应式布局。

## Files Added, Modified, Renamed, Or Removed

- Modified before this task: `web/src/shared/api/platform.ts`。
- Modified before this task: `web/src/shared/api/platform.test.ts`。
- Modified in this task: `docs/HANDOFF.md`。
- Modified in this task: `web/src/pages/Providers.tsx`。
- Modified in this task: `web/src/pages/Providers.module.css`。
- Modified in this cleanup: `web/src/styles/tokens.css`。
- Added in this task: `web/src/pages/Providers.test.tsx`。
- Modified in this task: `web/src/i18n/locales/zh-CN/user-model.json`。
- Modified in this task: `web/src/i18n/locales/en-US/user-model.json`。
- Generated/dirty before this task: `web/tsconfig.tsbuildinfo`。
- Added before this task: `docs/real-user-test-appstudio-agent-2026-08-05.md`。
- Modified in the retest continuation: `docs/real-user-test-appstudio-agent-2026-08-05.md`、`docs/HANDOFF.md`。
- Renamed/removed: none.

## Key Architectural Or Design Decisions

- 本次只做 UI 结构和组件迁移；保留 User Model 的请求与响应处理、权限判断、健康状态、默认模型条件和错误行为。
- 复用现有 `src/components/ui` 组件和任务中心列表骨架，不新建重复基础组件。
- 页面级样式继续归 `Providers.module.css` 所有，迁移过程中只减少 Legacy 依赖，不向 Legacy CSS 增加规则。
- 供应商、模型和默认模型的现有业务操作保持可达；不因视觉迁移删减功能。

## API, Schema, Dependency, Or Configuration Changes

- API/Schema: 本任务不计划变更。
- Dependencies: 本任务不计划变更。
- Configuration: 本任务不计划变更。
- Existing adapter change: 默认模型缺失数值码 `120600` 和符号码 `ERR_DEFAULT_MODEL_MISSING` 映射为空 `configs`；其他错误继续抛出。

## Verification Performed And Remaining Checks

- Passed before this task: `npm test -- src/shared/api/platform.test.ts`，8/8。
- Passed before this task: 新前端真实页面复测 ProviderType 加载、DeepSeek Provider 创建/检测、模型同步/检测和 `assistant.default` 保存。
- Passed: RBUG-004 live retest; empty revision shows an error rather than success, and the database snapshot count remains unchanged.
- Passed: `npx tsc -b --pretty`。
- Passed: `npx stylelint src/pages/Providers.module.css`。
- Passed: 目标文件 `git diff --check`。
- Passed: `npm test -- src/pages/Providers.test.tsx`，4/4。
- Passed: `npm test -- src/shared/api/platform.test.ts -t "User Model API"`，7/7（1 个非目标测试 skipped）。
- Passed: `npm test -- src/App.test.tsx -t "uses released User Model permissions"`，1/1（9 个非目标测试 skipped）。
- Passed: 最终目标文件 `git diff --check`。
- Passed after CSS cleanup: `npx stylelint src/pages/Providers.module.css src/styles/tokens.css`。
- Passed after CSS cleanup: `npm run check:semantic-tokens`。
- Passed after CSS cleanup: `npm test -- src/pages/Providers.test.tsx`，4/4。
- Passed after CSS cleanup: `npm test -- tests/style-ownership.test.ts -t "Providers"`，1/1（13 个非目标测试 skipped）。
- Passed after CSS cleanup: CSS Module 定义/引用差集为空，废弃 token 与 `modelHealthIcon` 引用搜索为空，`npx tsc -b --pretty` 和 `git diff --check` 通过。
- Remaining: 登录后的浏览器桌面/窄屏验证。

## Outstanding Tasks

- 运行浏览器桌面/窄屏视觉与交互验证。
- 登录 in-app browser 后完成桌面和窄屏验证并刷新 handoff。
- 配合服务端继续 RBUG-005 Build Artifact/Asset Library 身份注册修复及后续页面复测。

## Known Issues And Risks

- 当前工作树包含进入本任务前的 User Model API 修复、测试报告和生成缓存；不得覆盖或回退。
- `Providers.tsx` 当前体积较大，迁移必须避免把等价 UI 调整扩大为业务重构。
- 本地运行数据包含真实 Provider 配置；浏览器验证不得暴露或写入 API key。
- in-app browser 当前没有登录态，访问 `/providers` 会重定向到 `/login?next=%2Fproviders`；不得伪造或复用凭据绕过登录。

## Exact Recommended Next Step

在已打开的 in-app browser 完成登录，然后验证 `/providers` 桌面和窄屏布局及核心交互；不要提交或显示 API key。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
