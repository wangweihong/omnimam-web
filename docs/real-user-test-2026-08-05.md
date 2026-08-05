# OmniMAM 真实用户测试异常记录

## 测试信息

- 日期：2026-08-05（Asia/Shanghai）
- 入口：`http://127.0.0.1:9990/login?next=%2F`
- 账号：`admin`（管理员）
- 普通用户补测账号：`e2e_signup_20260805`（USER；不记录密码）
- 测试方式：应用内浏览器，真实登录态和页面交互
- 模型测试：被模型管理页阻断；API key 不写入仓库或本文件

## 当前结论

管理员基线测试已完成 14 个测试域、42 个测试项；本轮又使用真实注册的普通用户补测 20 项，累计 62 项均已给出状态判定。管理员基线记录 `BUG-001` 至 `BUG-012`；普通用户补测新增注册审批语义和管理页权限边界异常，记录 `BUG-013`、`BUG-014`。AppStudio 仍按“必须正常创建并运行”标准判定为未完成，Agent Runtime 虽可进入 `IDLE`，但消息 Invocation 仍失败；真实 DeepSeek 仍被模型配置阻断。

## 完整测试项清单

说明：`通过` 只表示该测试项的预期行为已在真实 UI 中验证；`失败` 表示业务结果不符合预期；`阻断` 表示因前置故障无法继续；`观察` 表示发现风险或异常现象但未单独判定为功能失败；`未测试` 表示本轮没有执行，不得视为通过。

| 编号 | 测试域 | 测试项 | 页面/入口 | 状态 | 结果或关联异常 |
|---|---|---|---|---|---|
| T-001 | 认证 | 登录页加载、账号密码控件、登录提交 | `/login?next=%2F` | 通过 | 控件唯一可定位，登录成功进入 `/dashboard` |
| T-002 | 认证 | 错误账号/密码提示 | `/login` | 通过 | 使用错误凭据提交后显示 `OPAQUE login failed`，未泄露账号是否存在 |
| T-003 | 认证 | 退出登录 | 用户菜单 | 观察 | 首次点击超时，重新定位后退出成功；见“全局交互观察项” |
| T-004 | 认证 | 退出后访问受保护页 | `/dashboard` | 通过 | 退出后直接访问 `/dashboard` 重定向到 `/login?next=%2Fdashboard` |
| T-005 | 认证 | 重新登录和会话恢复 | `/login` | 通过 | 使用管理员测试账号重新登录成功回到 `/dashboard` |
| T-006 | 全局偏好 | 中文/English/中文切换 | 全局语言按钮 | 通过 | 已验证语言切换链路 |
| T-007 | 全局偏好 | 深色/浅色主题切换及登录后保持 | 全局主题按钮 | 通过 | 已恢复深色；重新登录后仍为深色 |
| T-008 | 全局偏好 | 用户菜单打开、个人资料入口 | 全局用户菜单 | 通过 | 菜单可打开，个人资料页及身份子页面均可进入并加载 |
| T-009 | 全局通知 | 通知中心入口和页面加载 | `/notifications` | 通过 | 通知中心可打开，默认有 4 条通知 |
| T-010 | 全局通知 | 全部/未读/需要处理/任务通知筛选 | `/notifications` | 通过 | 已读到筛选控件和数量，未读筛选可用 |
| T-011 | 全局通知 | 画布/系统/已归档空态筛选 | `/notifications` | 部分通过 | 系统筛选显示正确空态；画布/已归档仅确认控件可见，未逐项验证数据 |
| T-012 | 全局通知 | 查看任务、归档通知 | `/notifications` | 通过 | 已查看一条任务通知并归档一条通知；活动通知 3 条、已归档 1 条，归档筛选可见 |
| T-013 | 工作台 | Dashboard 首屏、统计、继续工作、系统动态 | `/dashboard` | 通过 | 页面和主要区域可加载 |
| T-014 | 工作台 | Dashboard 快捷入口 | `/dashboard` | 部分通过 | 画布、素材库、任务中心入口均可跳转；通知中心存在两个同名入口，未重复执行 |
| T-015 | 导航 | 一级模块导航 | 全局侧栏 | 通过 | 素材、应用、任务、AppStudio、智能体、画布、身份、平台入口可见 |
| T-016 | 素材管理 | 模块首页和主要入口加载 | `/assets` | 通过 | 主要页面可进入 |
| T-017 | 素材管理 | 上传、预览、编辑、删除、衍生表示 | `/assets/*` | 部分通过 | 文本素材创建、预览、编辑、版本/来源查看、回收站和永久删除通过；系统文件选择器无法注入，真实文件上传未完成，衍生表示未单独验证 |
| T-018 | 应用平台 | 概览和应用页面加载 | `/applications/overview` | 通过 | 应用平台主要入口可加载 |
| T-019 | 应用平台 | 创建、编辑、发布、调用应用 | `/applications/*` | 失败 | 能力页可见 `deepseek-official`，但模板/工作流列表为空；创建应用返回 `ERR_AIAPP_TEMPLATE_SOURCE_INVALID`，未进入编辑、发布和调用阶段；见 BUG-012 |
| T-020 | 任务中心 | 概览、任务列表、状态展示 | `/task-center` | 通过 | 任务中心概览和列表可打开 |
| T-021 | 任务中心 | 调度计划空态、筛选、分页 | `/task-center/schedules` | 通过 | 空态、筛选、分页状态可用；列表当前为空 |
| T-022 | 任务中心 | DAG 任务组详情、执行图谱、任务列表、时间线、运行数据 | `/task-center/*` | 通过 | 已有成功 DAG 的详情视图可打开并展示状态/结果 |
| T-023 | 任务中心 | 原子任务失败详情、尝试记录、重跑入口 | `/task-center/atomic/*` | 失败 | Agent runtime start 三次失败，ready endpoint 无效；见 BUG-004 |
| T-024 | 任务中心 | 全局“新建”菜单 | 任务中心右上角“新建” | 失败 | 只出现成功提示，未展示菜单或表单；见 BUG-003 |
| T-025 | 任务中心 | 创建/运行/取消/重试任务 | `/task-center/*` | 部分通过 | 对失败的 Agent runtime 任务执行重跑并最终成功；主动创建、取消和其他任务类型重试未单独验证 |
| T-026 | AppStudio | 列表页加载、项目卡片、打开详情 | `/studio/appstudio` | 通过 | 列表可加载，项目卡片可打开 |
| T-027 | AppStudio | 通过快捷创建表单创建项目 | `/studio/appstudio` | 部分通过 | 项目记录创建成功并进入详情，但不等于应用创建通过 |
| T-028 | AppStudio | 项目详情、源码、构建、预览、运行、发布 | `/studio/appstudio/:id` | 失败 | 详情/发布区域为空，无运行入口；见 BUG-009、BUG-011 |
| T-029 | AppStudio | 编辑项目名称/描述 | 项目详情“编辑项目” | 通过 | 弹窗可打开，取消路径可用；未保存修改 |
| T-030 | AppStudio | 创建后实际运行并访问应用 | `/studio/appstudio/:id` | 阻断 | 无运行/预览入口，不能进行真实应用运行验证；见 BUG-011 |
| T-031 | 智能体 | Agent 列表和创建 Agent | `/studio/agents` | 通过 | Agent 可通过 UI 创建 |
| T-032 | 智能体 | Session 创建和会话页面 | `/studio/agents/:id/sessions` | 通过 | Session 可通过 UI 创建并进入页面 |
| T-033 | 智能体 | Runtime 启动、状态变化、停止 | Agent Session 页面 | 部分通过 | `STARTING` 进入 `IDLE`，停止请求已提交；关联 runtime ensure 风险见 BUG-004 |
| T-034 | 智能体 | Runtime 就绪后发送消息并获得回复 | Agent Session 页面 | 失败 | 两次 Invocation 均为 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`；见 BUG-010 |
| T-035 | 身份与平台 | 用户、角色、组、会话、权限、服务账号、注册申请、平台概览、认证配置、审计入口 | `/identity/*`、`/platform/*` | 部分通过 | 用户、角色、组、会话、权限、服务账号、注册申请、平台概览、认证配置和审计页面均可加载；服务账号/注册申请有 i18n key，平台信息为 unknown，见 BUG-006、BUG-008 |
| T-036 | 身份与平台 | 权限目录关键词搜索 | `/identity/permissions` | 失败 | 输入关键词后总数和列表不变；见 BUG-005 |
| T-037 | 身份与平台 | 审计日志关键词搜索 | `/platform/audit-logs` | 失败 | 输入关键词后总数和列表不变；见 BUG-005 |
| T-038 | 身份与平台 | 认证后操作审计主体 | `/platform/audit-logs` | 观察 | 多条记录操作者显示 `ANONYMOUS`；见 BUG-007 |
| T-039 | 模型管理 | 模型提供商列表、刷新、默认模型配置入口 | `/providers` | 失败 | 请求失败 `No default model config from User Model`，无可见添加入口；见 BUG-001 |
| T-040 | AI Chat | 页面、助手、新话题、输入框、发送控件 | `/ai-chat` | 部分通过 | 页面和输入框可加载，但无默认模型且发送禁用；见 BUG-002 |
| T-041 | AI Chat | 真实 DeepSeek 请求、流式响应、历史消息、异常反馈 | `/ai-chat` | 阻断 | 被 BUG-001/002 阻断，未发起请求，不能判定模型链路通过 |
| T-042 | 安全与兼容 | 控制台错误、网络请求、响应契约、权限边界、并发、刷新恢复、跨浏览器 | 运行态 | 部分通过 | Dashboard 刷新后仍保持管理员会话并恢复首屏；当前页面控制台无 error，仅有 Electron 开发环境 CSP warning。非管理员权限边界、并发和跨浏览器未完成，无法仅凭管理员单会话判定 |

### 清单统计

- 测试域：14 个；测试项：42 项。
- 已完成状态判定：42 项（含通过、失败、部分通过、观察和阻断）；没有把未完成的子步骤单独统计为通过。
- 明确通过：21 项。
- 部分通过：9 项；观察项：2 项。
- 明确失败：8 项测试项；关联 12 条异常记录 `BUG-001` 至 `BUG-012`（其中 BUG-009 与 BUG-011 属于同一 AppStudio 现象的不同验收层次，BUG-005 同时覆盖权限目录和审计日志搜索）。
- 阻断：2 项（T-030、T-041）。

## 普通用户补充测试项

测试账号：`e2e_signup_20260805`，角色 `USER`。普通用户导航只展示素材、应用、任务、AppStudio、智能体、画布；身份与平台管理不在主导航中。以下结果是在注册用户真实登录态下取得，未通过接口直调或直接写库绕过页面。

| 编号 | 测试域 | 测试项 | 页面/入口 | 状态 | 结果或关联异常 |
|---|---|---|---|---|---|
| T-043 | 普通用户注册 | 公开注册、注册后登录和审批状态 | 登录页注册入口 | 失败 | 提交注册后立即进入 Dashboard，未等待管理员审批；页面文案仍写明需审批后访问，见 BUG-013 |
| T-044 | 普通用户权限 | 主导航范围和普通工作区进入 | 全局侧栏 | 通过 | 素材、应用、任务、AppStudio、智能体、画布可见并可进入；身份与平台管理不显示 |
| T-045 | 普通用户权限 | 直接访问身份管理页 | `/identity/users`、`/identity/roles`、`/identity/permissions`、`/identity/service-accounts`、`/identity/registration-applications` | 通过 | 均重定向到 `/dashboard`，未进入管理员列表 |
| T-046 | 普通用户身份 | 查看个人资料和当前登录会话 | `/identity/profile`、`/identity/sessions` | 通过 | 可查看自身资料和当前会话；未执行密码修改或撤销会话 |
| T-047 | 普通用户权限 | 直接访问平台管理页 | `/platform/overview`、`/platform/audit-logs`、`/platform/auth-config` | 部分通过 | 页面壳和部分管理控件可见，但数据接口均返回 `permission denied`；见 BUG-014 |
| T-048 | 模型管理 | 普通用户刷新模型提供商配置 | `/providers` | 失败 | 页面仍请求失败 `No default model config from User Model`，无可用配置；见 BUG-001 |
| T-049 | AI Chat | 普通用户输入区和发送能力 | `/ai-chat` | 失败 | 页面和输入框可见，但显示未设置默认模型，发送按钮禁用；见 BUG-002 |
| T-050 | 应用平台 | Provider 能力、模板、工作流、引擎子页加载 | `/applications/provider-capabilities`、`/applications/templates`、`/applications/workflows`、`/applications/engines` | 通过 | 页面可加载；Provider 能力列表可见 `deepseek-official`，模板/工作流/引擎当前为空 |
| T-051 | 应用平台 | 普通用户创建应用 | `/applications/apps` | 失败 | 填入测试名称和 `deepseek-official` 后创建失败：`ERR_AIAPP_TEMPLATE_SOURCE_INVALID`；见 BUG-012 |
| T-052 | AppStudio | 普通用户创建项目并打开详情 | `/studio/appstudio` | 部分通过 | 项目创建成功并显示“就绪”，详情页可打开；项目 ID 为 `a0c6e5e7-6849-4a3b-88d9-e8386d5da4ff` |
| T-053 | AppStudio | 普通用户创建后构建、预览、运行应用 | `/studio/appstudio/a0c6e5e7-6849-4a3b-88d9-e8386d5da4ff` | 阻断 | 详情只有摘要和空的“项目详情与发布”，没有源码、构建、预览、运行或发布入口；见 BUG-011 |
| T-054 | 智能体 | 普通用户创建 Agent | `/studio/agents` | 通过 | Agent `E2E Normal User Agent 20260805` 创建成功，ID 为 `951b7bd7-eda5-4f0f-9985-a9c583bc5482` |
| T-055 | 智能体 | 普通用户创建和进入 Session | Agent 详情 | 通过 | Session 创建成功，ID 为 `af498d41-6bbd-4d3d-ba76-31a2731ad700` |
| T-056 | 智能体 | 普通用户启动、等待和停止 Runtime | Agent 详情 | 部分通过 | `STARTING` 约 7 秒后进入 `IDLE`；停止请求后约 4 秒变为 `SUSPENDED` |
| T-057 | 智能体 | Runtime 就绪后发送消息并获取 Invocation | Session 详情 | 失败 | 消息写入 Session，但 Invocation 失败为 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`；见 BUG-010 |
| T-058 | 任务中心 | 普通用户查看任务中心和本人运行记录 | `/task-center` | 通过 | 页面可加载，能看到本次 `Agent runtime start/stop` 成功记录 |
| T-059 | 任务中心 | 普通用户查看调度计划列表 | `/task-center/schedules` | 通过 | 页面、筛选和空列表可加载，当前无调度计划和创建入口 |
| T-060 | 创作画布 | 普通用户查看画布并打开新建表单 | `/canvases/overview`、`/canvases` | 部分通过 | 画布概览可加载，新建表单可打开后取消；未创建持久化画布 |
| T-061 | 素材管理 | 普通用户进入素材管理 | `/assets` | 部分通过 | 素材概览、上传和新建集合入口可见；本轮未重复执行文件选择器受限的真实上传 |
| T-062 | 全局通知 | 普通用户查看通知中心和筛选状态 | `/notifications` | 通过 | 通知中心可打开，当前各筛选计数为 0 并显示正确空态 |

### 普通用户补测统计

- 普通用户补测：20 项；通过 9 项、部分通过 5 项、失败 5 项、阻断 1 项。
- 与管理员基线合并：62 项；原有 12 条异常，加上 `BUG-013`、`BUG-014` 共 14 条异常记录。

## 测试限制与未完成子项

- 素材真实文件上传未完成：应用内浏览器无法向系统文件选择器注入测试文件；已完成的文本素材测试数据已预览、编辑、回收站处理并永久删除，无残留。
- 应用平台创建失败后，编辑、发布和调用无法继续；模板/工作流为空且创建接口返回 `ERR_AIAPP_TEMPLATE_SOURCE_INVALID`。
- T-042 的非管理员权限边界、并发行为和跨浏览器兼容性需要额外测试账号、并发工具或其他浏览器环境；当前管理员单会话只完成控制台、刷新恢复和页面契约的可见检查。
- 真实 DeepSeek 请求仍被模型管理页阻断，未绕过正常 UI 写入配置或直接发起请求。

## 异常记录

### 代码分析与处理结果（2026-08-05）

下表是在保留上述真实用户测试现场结果的基础上，对当前 Web 实现、直接相关契约和目标测试进行的归因。这里的“已修复”表示前端代码及目标模块测试已完成，不等同于已重新执行完整浏览器闭环。

| 编号 | 归因 | 分析与处理结果 |
| --- | --- | --- |
| BUG-001 | 前端 | `/providers` 使用了不存在的 `provider.manage`，且默认模型缺失会使整个 Provider 聚合请求失败。已改用 SSOT 的 `MODEL_CONFIG_READ` / `MODEL_CONFIG_WRITE`，并仅将 `ERR_DEFAULT_MODEL_MISSING` 映射为空配置；其他错误继续上抛。 |
| BUG-002 | 配置状态，受前端 BUG-001 连带影响 | AI Chat 在没有默认模型时禁用发送符合当前契约。BUG-001 修复后可先进入模型管理完成配置；真实 DeepSeek 调用仍需在有可用 Provider 和默认模型的环境复测。 |
| BUG-003 | 前端 | 全局“新建”按钮只有成功 toast，没有菜单或创建语义。SSOT 未定义该跨领域入口，已移除误导按钮及废弃文案；各模块继续使用自身创建入口。 |
| BUG-004 | 后端/运行环境 | 前端正确展示原子任务返回的三次失败和 ready endpoint 错误，没有证据表明 Web 请求或状态映射错误。需排查 runtime ensure 服务返回值与运行环境。 |
| BUG-005 | 后端/运行环境 | 权限目录和审计日志均会把输入关键词提交到各自列表接口；已补测试覆盖请求参数。运行环境返回未过滤结果，需检查服务端 keyword 过滤。 |
| BUG-006 | 前端 | Identity URL 使用 kebab-case，而语言包 key 使用 camelCase；同时工作区标题错误走 `common` namespace。已增加路由 key 映射并显式使用 `identity` namespace。 |
| BUG-007 | 后端 | 前端按接口响应展示审计主体，没有在 Web 端生成或覆盖 `ANONYMOUS`。需排查认证上下文到审计事件的服务端传递。 |
| BUG-008 | 后端/部署配置 | 平台概览按接口返回展示运行元数据；当前返回 `unknown`，没有发现前端字段映射错误。需补齐服务端版本和部署环境元数据。 |
| BUG-009 | 前端可发现性 + 后端数据 | AppStudio 已实现 Source、Preview、Version、Build、RuntimeConfig、Release 和 Runtime 区域，但 `<details>` 默认折叠造成“区域为空”的观感。已改为默认展开；具体数据与操作能否成功仍取决于后端返回。 |
| BUG-010 | 后端任务链路 | Web 已创建消息和 Invocation，并展示 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`；失败发生在 Agent Invocation 与 Task Center/Runtime 绑定链路。 |
| BUG-011 | 前端可发现性 + 后端能力 | 与 BUG-009 共用生命周期区域，默认展开修复了入口不可见；源码生成、Build、Preview、Release 和 Runtime 的真实闭环仍需后端能力就绪后复测。 |
| BUG-012 | 后端数据/契约实现 | 页面提交现有能力来源，接口返回 `ERR_AIAPP_TEMPLATE_SOURCE_INVALID`，且模板/工作流数据为空；未发现前端伪造来源或漏传已选来源的证据。 |
| BUG-013 | 前端文案 + 待确认的后端策略 | SSOT 支持由当前注册策略决定后续流程，页面却固定承诺管理员审批。已改为策略中性文案；若环境配置为审批模式但服务端仍直接签发有效会话，则属于后端授权缺陷。 |
| BUG-014 | 前端 | 侧栏会隐藏无权限入口，但平台路由未执行同等守卫。已为概览、认证配置和审计日志补充对应权限检查，无权限时重定向 Dashboard。 |

目标测试结果：`App.test.tsx`、`platform.test.ts`、`IdentityManagement.test.tsx`、`LoginPage.test.tsx`、`studio-domains.test.tsx` 共 41 项通过。未将后端或运行环境问题包装为前端成功状态。

### BUG-001 模型管理页加载失败，无法配置默认模型

- 页面：`/providers`
- 复现步骤：登录后进入模型管理页；点击“刷新”。
- 预期：展示提供商/模型列表，并允许配置默认模型。
- 实际：页面显示“请求失败”，详细信息为 `No default model config from User Model`；刷新后仍可复现，提供商列表未加载。
- 影响：无法通过正常 UI 配置 DeepSeek，阻断 AI Chat 真实模型验证。
- 证据：页面可见错误文本；刷新后同样出现。
- 初步归因：用户默认模型配置接口或初始化数据缺失；需结合后端接口日志确认。

### BUG-002 AI Chat 无可用模型，发送操作被阻断

- 页面：`/ai-chat`
- 复现步骤：登录后进入 AI Chat，检查模型选择和发送区域。
- 预期：存在可用模型，输入消息后发送按钮可用。
- 实际：页面显示未设置默认模型相关状态；无可用模型，发送按钮禁用；尚未发起模型请求。
- 影响：无法验证对话、流式结束、错误反馈和历史状态。
- 证据：页面可见无默认模型状态，发送按钮为禁用状态。
- 初步归因：与 BUG-001 共享默认模型配置缺失。

### BUG-003 全局“新建”提示成功但未展示创建菜单

- 页面：`/task-center/schedules`（同类按钮在任务中心页面可见）。
- 复现步骤：进入调度计划页，点击右上角“新建”。
- 预期：展示可创建的调度计划/任务类型菜单或直接打开创建表单。
- 实际：页面仅出现提示“已打开全局新建菜单”，未显示菜单、弹窗或创建表单。
- 影响：无法从该入口开始创建调度计划；是否为页面无可用创建类型仍需核对其他领域入口。
- 证据：点击后 DOM 仅出现 status 提示，页面仍停留在空列表。
- 初步归因：全局新建菜单状态未渲染或当前上下文未提供可创建项。

### BUG-004 智能体运行任务失败并报告无效 ready endpoint

- 页面：`/task-center/atomic/56103148-1f34-47f2-a8ce-e8eef60b3d2b`
- 复现步骤：进入原子任务列表，打开失败任务 `Agent runtime start`。
- 预期：智能体运行任务成功启动，或失败时提供可执行恢复路径。
- 实际：`agent.runtime.ensure` 3 次尝试均失败；最近错误为 `agent runtime ensure returned an invalid ready endpoint`。详情页提供“重跑 Agent runtime start”按钮，但本次测试未点击，避免产生新的持久化任务。
- 影响：智能体运行时无法正常启动；需联动智能体页面复测。
- 证据：详情页显示失败状态、当前尝试 `3`、三条失败尝试和最近错误文本。
- 初步归因：运行时就绪端点配置或服务返回值不符合契约；需检查运行时服务日志/接口响应。

### BUG-005 权限目录和审计日志关键词搜索不生效

- 页面：`/identity/permissions`、`/platform/audit-logs`
- 复现步骤：在权限目录“搜索列表”输入 `workflow.run` 并等待、回车；在审计日志“关键词”输入 `platform.auth_config.update` 并等待。
- 预期：列表按关键词过滤，记录总数和分页随结果更新。
- 实际：权限目录仍显示 116 条记录、20 条/页；审计日志仍显示 583 条记录、20 条/页，列表内容未改变。
- 影响：管理员无法通过关键词快速定位权限或审计事件，降低排障和审计效率。
- 证据：输入值保持在控件中，但两个页面的总数/分页和可见记录均不变；回车后仍不变。
- 初步归因：筛选参数未绑定查询请求或列表组件未应用本地过滤；需核对接口请求参数与响应。

### BUG-006 身份子页面显示未解析的国际化 key

- 页面：`/identity/service-accounts`、`/identity/registration-applications`
- 复现步骤：从身份与访问导航进入服务账号和注册申请。
- 预期：页面标题和导航显示可理解的中文/英文文案。
- 实际：标题显示 `身份与访问 / identity.nav.service-accounts` 或 `身份与访问 / identity.nav.registration-applications`；导航描述也显示 `identity.nav.registrationApplications`、`identity.pages.registrationApplicationsDesc`。
- 影响：管理员无法从标题判断页面含义，中文界面一致性受损。
- 证据：页面 DOM 可见原始 i18n key；相关表格本身可加载。
- 初步归因：对应语言包缺失或 key 命名与读取路径不一致。

### BUG-007 审计日志操作者显示为 ANONYMOUS

- 页面：`/platform/audit-logs`
- 复现步骤：登录后访问多个页面，再查看审计日志最新记录。
- 预期：已认证管理员操作记录关联当前用户 `admin` 或明确的认证主体。
- 实际：最新的 `identity.http.get`、`platform-management.http.get` 等记录操作者均显示 `ANONYMOUS -`，结果为“成功”。
- 影响：管理审计无法准确追踪到具体用户，存在审计归属和合规风险。
- 证据：审计日志列表第 1–20 条中多条记录显示 `ANONYMOUS`，Request ID 可见并且请求路径为认证后页面接口。
- 初步归因：审计中间件未从登录上下文读取用户主体，或当前展示的记录并非同一认证链路；需结合 Request ID 和后端日志确认。

### BUG-008 平台概览版本和部署环境显示 unknown

- 页面：`/platform/overview`
- 复现步骤：登录后进入系统概览。
- 预期：显示当前运行版本和部署环境。
- 实际：平台名称为 `OmniMAM`，但版本和部署环境均显示 `unknown`。
- 影响：管理员无法从系统概览确认运行版本和环境，降低运维诊断能力。
- 证据：系统概览字段直接显示 `版本 unknown`、`部署环境 unknown`。
- 初步归因：平台元数据未配置、接口返回空值或前端未映射字段。

### BUG-009 AppStudio 就绪项目的详情与发布区域为空

- 页面：`/studio/appstudio/6eb62ac5-be6e-45e8-b818-4faa1075c203`、本次新建项目详情页
- 复现步骤：进入 AppStudio；打开就绪项目 `sadasda`，再通过“新建项目”创建 `E2E AppStudio test project for runtime status dashboard`；等待详情页加载完成。
- 预期：项目详情页展示源码、构建、预览或发布相关状态与可用操作。
- 实际：项目状态显示“就绪”，但“项目详情与发布”区域为空；等待后仍未出现详情、源码、构建、预览或发布控件。项目创建本身成功并进入详情页。
- 影响：无法从项目详情继续验证 AppStudio 的开发、构建、预览和发布闭环；不能把项目记录创建成功视为应用创建成功。
- 证据：就绪项目详情页 DOM 仅包含项目摘要和空的“项目详情与发布”区域；新建项目 ID 为 `0ed7b2e4-c09a-4751-80db-b99d3b7e4fd2`。
- 初步归因：项目详情数据未返回、详情组件未渲染，或后端尚未提供对应项目能力。

### BUG-011 AppStudio 正常创建后无法运行或预览应用

- 页面：`/studio/appstudio/0ed7b2e4-c09a-4751-80db-b99d3b7e4fd2`
- 复现步骤：通过 AppStudio 列表页的“快捷创建 AppStudio 项目”表单创建 `E2E AppStudio test project for runtime status dashboard`；从“应用项目”列表打开该项目；等待项目显示“就绪”；点击“编辑项目”检查可用操作后取消。
- 预期：正常创建应用后，项目详情应提供源码、构建、预览或运行入口，并能得到可访问的运行结果。
- 实际：项目创建请求成功并进入详情页，状态显示“就绪”；详情页只有项目摘要和空的“项目详情与发布”区域。编辑弹窗仅包含名称、描述、取消、保存，没有源码、构建、预览、运行或发布控件；本次无法启动或访问应用运行结果。
- 影响：AppStudio 的真实用户创建与运行链路阻断，不能以数据库中存在项目记录或页面显示“就绪”作为通过。
- 证据：列表页显示该项目卡片；详情页显示项目 ID `0ed7b2e4-c09a-4751-80db-b99d3b7e4fd2`、状态“就绪”和空的“项目详情与发布”；编辑弹窗操作范围仅限名称/描述。
- 初步归因：创建后的应用详情、运行时或发布能力未返回/未渲染，或当前环境未提供 AppStudio 运行能力；需结合对应接口响应和运行任务确认。

### BUG-010 Agent Runtime 就绪后消息 Invocation 仍不可用

- 页面：`/studio/agents/a64de0d1-8e06-4a1c-8331-6a2b76753372/sessions/88ede3a6-e0bf-4e82-acfc-3c5cd503adca`
- 复现步骤：创建 Agent `E2E Agent 20260805 Runtime`；创建 Session `E2E Session 20260805 Conversation`；启动 Runtime，等待状态从 `STARTING` 变为 `IDLE`；发送两条中文消息。
- 预期：Runtime 就绪后消息创建 Invocation，最终返回 Agent 回复，并在 Invocation 表展示成功或可恢复的失败原因。
- 实际：Runtime 经过约 8 秒进入 `IDLE`，但两次发送均只新增失败 Invocation：`CHAT / ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`；没有 Agent 回复，AtomicTask 和 Runtime Session 均为 `-`。页面仅提示“消息已发送”。
- 影响：Agent 的核心对话能力不可用；Runtime 状态与实际可执行性不一致，且用户提示没有暴露失败原因。
- 证据：Session 消息数从 0 增至 2，Invocation 两行均为“失败 / ERR_AGENT_INVOCATION_TASK_UNAVAILABLE”；创建的 Agent ID 与 Session ID 已列于页面路径。
- 初步归因：Agent Invocation 对应 Task Center 任务未创建、不可用或未绑定已就绪 Runtime；需核对后端任务接口和 Runtime 绑定契约。

### BUG-012 应用平台创建时模板来源校验失败

- 页面：`/applications/*` 应用创建流程
- 复现步骤：登录后进入应用平台创建流程；在能力来源中选择页面可见的 `deepseek-official`；提交应用创建。
- 预期：模板/工作流来源可被识别，应用创建成功并进入可编辑、发布和调用阶段。
- 实际：模板和工作流列表为空；提交后返回 `ERR_AIAPP_TEMPLATE_SOURCE_INVALID`，页面提示 `ApplicationTemplate 的联合能力来源不合法。`，未创建可继续运行的应用。
- 影响：应用平台无法完成从能力选择到应用创建的正常用户闭环，后续编辑、发布和调用均无法验证。
- 证据：页面可见可用能力 `deepseek-official`，创建提交返回上述错误码和错误文本；未通过数据库写入或接口直调绕过失败。
- 初步归因：模板/工作流来源数据与创建接口允许的联合能力来源不一致，需核对模板来源配置和接口响应契约。

### BUG-013 普通用户注册后绕过审批直接进入 Dashboard

- 页面：公开注册流程（从 `/login` 的注册入口进入）
- 复现步骤：退出管理员；通过公开注册表单注册 `e2e_signup_20260805`；提交后观察跳转和登录态。
- 预期：注册申请进入待审批状态，或在审批通过前不能访问工作区；这与注册页“管理员审批通过后方可访问”的文案一致。
- 实际：注册提交后立即进入 Dashboard，普通用户已获得有效登录态，无审批等待页或待审核提示。
- 影响：注册流程的页面语义与实际访问控制不一致；若审批是业务必需条件，则存在未审批账号直接使用工作区的风险。
- 证据：提交后 URL 进入 Dashboard；用户菜单显示 `e2e_signup_20260805` 和“用户”，普通用户主模块可访问。
- 初步归因：注册接口直接签发有效会话，审批状态未参与登录授权，或前端审批文案未对应当前注册模式；需核对注册状态和登录策略契约。

### BUG-014 普通用户可见平台管理页面壳，但数据接口统一拒绝

- 页面：`/platform/overview`、`/platform/audit-logs`、`/platform/auth-config`
- 复现步骤：使用普通用户直接打开上述 URL；分别等待页面初始化请求完成。
- 预期：无权限用户被路由守卫重定向，或统一显示明确的无权限页面，不展示可操作的管理页面壳。
- 实际：三个 URL 均保留平台管理页面标题、筛选/刷新/导出等部分控件；页面数据请求返回 `The current principal is not authorized for the operation.:permission denied`。主导航本身不显示平台管理入口。
- 影响：权限边界表现不一致，普通用户会看到可疑的管理入口和错误状态；虽然本轮未观察到平台数据泄露或管理操作成功，但会造成误导并增加前端权限处理风险。
- 证据：普通用户访问 `/platform/overview`、`/platform/audit-logs`、`/platform/auth-config` 均保持原 URL；页面分别显示请求失败和 `permission denied`。
- 初步归因：前端路由未复用导航权限守卫，页面组件先渲染后由数据接口拒绝；需统一路由级权限和错误态处理。

## 已通过项

- 管理员登录成功并跳转 Dashboard。
- Dashboard、素材管理、应用平台和任务中心入口可加载。
- 任务中心概览、调度计划、任务组、原子任务列表可加载。
- DAG 运行详情的执行图谱、任务列表和运行数据视图可打开；已有成功 DAG 能展示节点状态和运行结果。
- AppStudio、智能体、创作画布、身份与访问、平台管理主要页面可加载；无副作用的创建/编辑弹窗取消路径可用。
- AppStudio 项目可通过真实 UI 创建，进入详情页；Agent 和 Session 可通过真实 UI 创建，Runtime 可启动至 `IDLE`，资源清理时已提交停止 Runtime 请求。
- AppStudio 已按“页面创建后必须运行”的标准复核：创建项目和进入“就绪”通过，但源码、构建、预览、运行和发布入口均缺失，运行验证失败。
- 通知中心可打开；默认展示 4 条未读/待处理任务通知；“未读”“系统”等筛选可切换，系统筛选显示正确空态。
- 错误凭据提示为 `OPAQUE login failed`；退出后访问 `/dashboard` 会重定向到 `/login?next=%2Fdashboard`。
- 已查看并归档通知；活动通知 3 条、已归档 1 条，已归档筛选可见。
- 文本素材的创建、预览、编辑、版本/来源查看、回收站和永久删除链路通过，测试素材已清理。
- 失败 Agent runtime 任务可通过页面重跑并最终成功；这不等于 Agent 消息 Invocation 已通过。
- Dashboard 画布、素材库和任务中心快捷入口可跳转；页面刷新后管理员会话和 Dashboard 首屏可恢复。
- 用户菜单可打开；退出登录第一次点击出现超时，重新定位菜单项后退出成功回到 `/login`；使用管理员测试账号重新登录成功回到 `/dashboard`，深色主题保持。
- 普通用户注册账号 `e2e_signup_20260805` 可登录并使用素材、应用、任务、AppStudio、智能体和画布主模块；身份管理员页面直接访问会重定向到 Dashboard。
- 普通用户个人资料和当前登录会话可查看；任务中心可看到本人触发的 Runtime 任务，通知中心可加载并显示空态。
- 普通用户 Agent 可创建 Agent、Session，Runtime 可由 `STARTING` 进入 `IDLE`，停止后进入 `SUSPENDED`；这不等于消息 Invocation 成功。
- 普通用户 AppStudio 项目可通过真实 UI 创建并进入“就绪”详情，但已按运行标准判定为未完成，不能把项目记录视为应用创建成功。

## 阻断与后续验证

- 真实 DeepSeek 请求仍被 BUG-001/BUG-002 阻断；必须先通过正常 UI 配置默认模型，才能验证请求、流式响应、历史消息和异常反馈。
- AppStudio 通过正常 UI 创建并运行真实应用仍被 BUG-011 阻断；不能把项目记录或“就绪”状态视为运行通过。
- 普通用户注册审批语义与实际登录结果不一致，见 BUG-013；需要明确当前注册模式是即时生效还是审批后生效。
- 普通用户访问平台管理页时出现页面壳与数据权限错误不一致，见 BUG-014；需统一路由级权限守卫和无权限错误态。
- 素材真实文件上传受应用内浏览器系统文件选择器限制，需可注入的文件选择环境后补测；文本素材测试数据已永久删除。
- T-042 的非管理员权限边界、并发和跨浏览器验证需要额外账号、并发工具或浏览器环境。
- 控制台检查未发现应用 error；Electron CSP warning 是开发容器提示，浏览器工具的 Statsig 遥测告警也未归因于 OmniMAM。

## 本轮收尾核对

- `/providers`：仍显示 `请求失败 / No default model config from User Model`；没有可见“添加”按钮，默认模型页的三个模型选择框均禁用。
- `/ai-chat`：仍显示未设置默认翻译模型，发送按钮禁用；未发起 DeepSeek 请求。
- 普通用户：`/identity/users`、`/identity/roles`、`/identity/permissions`、`/identity/service-accounts`、`/identity/registration-applications` 均重定向到 `/dashboard`；`/platform/*` 三个测试页面保留页面壳但返回 `permission denied`。
- 普通用户 Agent：Runtime 已停止并最终显示 `SUSPENDED`；Session 中保留 1 条消息和 1 条 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE` 失败 Invocation。
- 普通用户 AppStudio：项目 `a0c6e5e7-6849-4a3b-88d9-e8386d5da4ff` 仍为“就绪”，详情与发布区域为空。
- API key：未写入仓库、异常文档或测试输出；未绕过 UI 直接写入模型配置。
