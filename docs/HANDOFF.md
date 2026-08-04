# Handoff

## Infrastructure API Analysis Checkpoint

- Current goal: 清理 Infrastructure 页面残留的 Agent/AppStudio/Task Center 聚合逻辑，保持页面只呈现 Runtime Provider 能力。
- Status: 已完成；只做前端等价重构，未新增 Infrastructure API、字段、权限码或业务状态。
- SSOT: `spec-v1.15.1` / `2d15f36c8c911373034b04d7861e8add5e54f48a`；当前 pin 中 Infrastructure S1/S2 仍为 Draft，`infra.*` 只接受受信服务身份，普通前端不得直接调用。
- Navigation evidence: `/studio/appstudio`、`/studio/agents` 是独立一级入口；`/platform/infrastructure` 是 Platform 分组下的独立入口；旧 `/studio/infrastructure` 只重定向到新路径。
- Root cause: `/platform/infrastructure` 仍渲染遗留 `InfrastructureOverview`。该组件按权限请求 Agent Runtime Provider、Agent 列表和 AppStudio 应用列表，并在标题、指标、能力卡片中引用 Agent/AppStudio；其中 AppStudio 查询目前只参与错误聚合，Studio 指标仍固定为 `-`。因此分析沿着组件的数据依赖得到 Agent/AppStudio，不能据此推断导航或产品归属仍属于它们。
- Current implementation issue: Provider 卡片仍跳转旧 `/studio/infrastructure`（随后重定向回自身），说明该组件仍是旧聚合控制台；页面也没有 `infra` 专属客户端。真正独立的 Infrastructure 页面尚未完成数据层替换。
- Backend/contract gap: 当前没有已发布的用户态 InfraRuntime/Node/Profile 或受控 AgentRuntime/StudioRuntime 摘要 API；Infrastructure S2 仍是 Task Center service-only 草稿。若要求真实 Infrastructure 数据，需要先由 SSOT/后端发布受控聚合契约，再重新生成 Web client，不能让 Web 直连 `/api/v1/infra/*`。
- Current in-progress work: 无；等待后续 Infrastructure 用户态 API/契约发布。
- Files modified: `web/src/App.tsx`、`web/src/components/ui/studio-domains.tsx`、`web/src/components/ui/domain-page.tsx`、`web/src/components/ui/studio-domains.test.tsx`、`web/src/i18n/locales/zh-CN/infrastructure.json`、`web/src/i18n/locales/en-US/infrastructure.json`、`docs/HANDOFF.md`。
- Files inspected: `web/src/App.tsx`、`web/src/components/ui/studio-domains.tsx`、`web/src/components/ui/domain-page.tsx`、`web/src/components/ui/studio-domains.test.tsx`、`web/src/App.test.tsx`、生成的 Agent/AppStudio clients、Infrastructure/Agent/AppStudio SSOT 入口文件。
- Verification: `cd web && npm test -- --run src/App.test.tsx src/components/ui/studio-domains.test.tsx` 通过（2 files / 8 tests）；`cd web && npm test -- --run src/components/ui/domain-page.test.tsx` 通过（1 file / 2 tests）；`cd web && npm run typecheck` 和 `git diff --check` 通过。未运行全仓库测试。
- Known issue/risk: 当前页面保留的 Provider 对账仍调用 Agent Runtime Provider 接口；Infrastructure 用户态 InfraRuntime/Node/Profile API 仍未发布，不能据此宣称已完成真实 Infrastructure 数据接入。
- Exact next step: 若要接入真实 Infrastructure 数据，先在 SSOT/后端发布用户态受控摘要契约，再生成 Web client 并替换当前 Provider query；不要恢复 Agent/AppStudio 聚合查询。

## Current Session Checkpoint

- Current goal: 修复 Agent 创建请求未携带 `agent_profile_id`、`workspace_type` 和 `workspace_id` 导致 `POST /api/v1/agents` 校验失败的问题；创建入口仅支持 `agent.hermes`。
- Status: 阻塞；已完成 SSOT pin、根版本、Agent Context/S1/S2 和必读 Web 规则核对，未修改业务组件。
- Scope: Agent 创建表单、请求组装、直接相关文案和测试；不新增或修改 API 契约、字段、权限码或业务状态。
- SSOT: `spec-v1.15.1` / `2d15f36c8c911373034b04d7861e8add5e54f48a`；Agent 创建契约来自当前 pin 的 Agent S1/S2，Profile 固定使用 `agent.hermes`。
- Key decision: Platform Agent 必须使用 `kind=platform`、`workspace_type=agent`，但当前 Web 没有合法的 AgentWorkspace ID 来源；不得生成或伪造 Workspace ID。
- Last successful action: 已确认当前创建表单提交旧版 `provider` 形态，生成 client 也未包含当前 OpenAPI 的 `agent_profile_id/workspace_type/workspace_id` 字段；重新生成会破坏现有 Agent 页面依赖，已回退该临时变更。
- Known blocker: S1 的创建流程要求 Platform Agent 由 Agent Service 创建或绑定 AgentWorkspace，当前 S2/后端却要求请求携带 `workspace_type` 和 `workspace_id`；Web 既无合法 ID 来源，也无创建/列表 Workspace 的已发布接口。
- Verification: 未运行目标测试或类型检查；本次没有保留业务代码变更，仅更新 handoff 记录阻塞。
- Exact next step: 明确 Platform Agent 的 Workspace ID 来源，或先发布/实现与 S1 一致的后端/API 流程；获得可用来源后再仅提交 `agent_profile_id: "agent.hermes"` 及合法 Workspace 字段，并补直接测试。

## Active Task Checkpoint

- Current goal: 修复平台认证配置数字字段的范围反馈，并在用户输入超过各参数最大值时立即钳制到该参数自己的 SSOT 上限。
- Status: 已完成；页面行为、错误反馈、文案、直接测试和静态检查均已完成。
- Scope: `web/src/pages/PlatformManagement.*`、平台管理中英文校验文案及直接测试；不修改 API、Schema、权限码或后端数据。
- Design decision: 每个字段复用同一份边界定义驱动 Zod、提示、`min/max` 和输入钳制；只强制钳制上限，下限继续通过明确错误提示校验，避免输入未完成时被强制改值。
- Files modified: `web/src/pages/PlatformManagement.tsx`、`web/src/pages/PlatformManagement.module.css`、`web/src/pages/PlatformManagement.test.tsx`、平台管理中英文 locale、`docs/HANDOFF.md`。
- Implementation completed: 8 个数字字段共享各自 SSOT 边界；输入超过字段上限时立即回写该字段最大值；范围提示常驻；错误使用明确危险色、字重、`aria-invalid`、`aria-describedby` 和 `role=alert`。
- Verification: `cd web && npm test -- --run src/pages/PlatformManagement.test.tsx` 通过（1 file / 4 tests）；`npm run typecheck`、目标 Stylelint、目标 `git diff --check` 均通过。
- Manual check: `http://localhost:5173` 返回 200；独立 in-app 浏览器因无登录态停在登录页，未绕过认证执行真实页面截图检查。
- Known issue/risk: 当前未发现目标实现问题；若需截图确认，可在已有登录态浏览器打开 `/platform/auth-config`。
- Exact next step: 审阅并提交本次平台认证配置修改；不要重复实现边界钳制或范围错误反馈。
- Note: 下方 AppStudio 检查点为工作区中已有的独立进行中工作，本任务不覆盖其源码或结论。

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
