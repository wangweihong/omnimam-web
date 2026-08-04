# Handoff

## Current Goal And Status

- Goal: 参考用户提供的两张界面，为 AppStudio 增加快捷创建主页，并将创建后的详情改为项目级 Coding Agent 对话工作台。
- Status: 已完成实现和目标模块验证，等待提交。
- Scope: AppStudio 首页与详情组件、同目录样式、AppStudio 中英文文案和直接相关测试；不新增 API、字段、权限码或业务状态。

## Work Completed In This Session

- 已读取 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md` 相关规则和 OmniMAM 设计系统 Skill。
- 已核对 `ssot` pin `2d15f36c8c911373034b04d7861e8add5e54f48a` 与 `SSOT_VERSION` 一致（`spec-v1.15.1`）。
- 已检查 AppStudio 创建章节、现有 `create_studio_application` 调用、首页组件、样式、文案和目标测试。
- 已确认本次不使用未落到当前客户端的草稿创建字段，只复用现有 `name/description` 请求。
- 已分析参考图：首页采用居中快捷创建区、示例需求、最近项目和“查看全部”入口，不保留无必要的统计区。
- 已分析详情参考图，并确认现有 Agent client 可读取 Session、Invocation 及其 Messages。
- 已确认 `StudioApplication` 未投影默认 Agent ID；详情页只能通过应用 `workspace_id` 匹配同一 Studio Workspace 的 Coding Agent，找不到时展示准备状态。
- 已实现“一句话，创建你的应用”快捷创建区、示例需求、换一批、最近项目和完整列表展开。
- 已实现项目级 Coding Agent 对话工作台：最近项目侧栏、真实 Invocation Messages、底部需求输入框以及项目详情与发布折叠区。
- 已通过本地真实登录态创建测试应用并检查桌面主页与详情；修复 `1280x720` 下底部输入框被固定最小高度推到首屏外的问题。

## Current In-Progress Work

- 无 AppStudio 实现工作进行中；等待只提交本任务文件。

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`。
- Modified: `web/src/components/ui/studio-domains.tsx`。
- Modified: `web/src/components/ui/studio-domains.module.css`。
- Modified: `web/src/components/ui/studio-domains.test.tsx`。
- Modified: `web/src/i18n/locales/zh-CN/appstudio.json`。
- Modified: `web/src/i18n/locales/en-US/appstudio.json`。

## Key Architectural Or Design Decisions

- 快捷创建直接复用现有 `create_studio_application({ name, description })`，不新增 prompt API 或请求字段。
- 项目名由用户输入的首句生成，完整输入作为 description；创建成功后沿用现有行为进入项目详情。
- 最近项目复用当前应用列表查询；“查看全部”展开原有搜索、状态筛选、刷新和分页能力。
- 创建控件继续由 `canManageStudioApplications` 控制，读取权限下仍可浏览最近项目。
- 详情页通过 `StudioApplication.workspace_id` 匹配 `Agent.workspace_id` 且 `workspace_type=studio` 的 Coding Agent，复用 Agent Session/Invocation API 展示并发送消息。
- 不在创建后自动发起 AgentInvocation；初始需求由应用 description 展示，用户在详情输入后才创建/复用 Session 并提交真实 Invocation。

## API, Schema, Dependency, Or Configuration Changes

- 无 API、Schema、依赖或配置变更。

## Verification Performed And Remaining Checks

- Passed: `cd web && npm test -- --run src/components/ui/studio-domains.test.tsx`（1 file / 5 tests）。
- Passed: `cd web && npm run typecheck`。
- Passed: `cd web && npx stylelint src/components/ui/studio-domains.module.css`。
- Passed: `git diff --check`。
- Passed: 本地真实登录态桌面浏览器检查；`1280x720` 下工作区为 `586px` 高，底部输入框完整位于视口内。
- Responsive CSS inspection: `760px` 和 `520px` 断点将工作台切换为单列、横向项目列表并恢复自然页面高度；当前 in-app Browser 不提供移动视口调整，未生成移动端实机截图。

## Outstanding Tasks

- 仅暂存 AppStudio 的 5 个源码/文案文件、目标测试和 `docs/HANDOFF.md`，排除并行的平台管理改动及 `web/tsconfig.tsbuildinfo`，然后提交。

## Known Issues And Risks

- AppStudio S1 创建章节包含当前生成客户端尚未支持的扩展字段；本任务不会使用这些字段。
- 当前 `StudioApplication` 响应没有默认 Agent ID，详情页需要读取 Coding Agent 列表后按 workspace 匹配；后续正式契约应优先增加稳定的一跳投影。
- 新应用创建后 Coding Agent 由后端异步准备；准备完成前输入框保持禁用并展示明确状态。
- 移动端响应式规则已检查但未在可调整移动视口的浏览器中进行截图验证。

## Exact Recommended Next Step

检查暂存区只包含 AppStudio 任务文件，创建 Git 提交；后续在移动设备或可调整视口的浏览器补一次视觉烟测。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
