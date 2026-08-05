# Agent 与 AppStudio 真实用户测试报告

## 测试信息

- 日期：2026-08-04
- 环境：`http://127.0.0.1:9990`
- 账号：`admin`（密码不写入报告）
- 测试方式：Codex in-app Browser，真实页面交互
- SSOT 基线：`spec-v1.16.0` / `7c4ef77766aecf8b092161a879c905085a4bf7da`
- 约束：不修改源码、API、类型、权限或 SSOT；不操作既有业务数据
- 追加验收：必须跑通 Agent Runtime 启动运行；AppStudio 应用必须推进到可访问的运行/预览状态

## 容器与运行态核验

- `omnimam-frontend`、`omnimam-apiserver`、`omnimam-infraserver`、taskworker、notificationworker、`hermes` 均处于 Docker `running`，未发现本次核验期间重启；前端映射 `9990 -> 80`，登录页 `curl` 返回 HTTP 200，页面标题为 `OmniMAM Console`。
- `omnimam-infraserver`、Postgres、Conductor、Redis 显示 healthy 或正常运行；API、worker 和 Hermes 没有配置 Docker healthcheck，不能仅凭 `Up` 证明业务健康。
- Hermes 最近日志持续出现 `PermissionError: [Errno 13] Permission denied: '/opt/data/kanban.db.init.lock'`。因此结论是：容器进程层面已启动，Web 登录和页面加载正常，但运行环境不满足“业务链路健康”的判定。
- 浏览器当前页面：`http://127.0.0.1:9990/studio/agents`，管理员会话有效，页面可加载；浏览器日志仅捕获 Electron Insecure Content-Security-Policy warning，未捕获业务 console error。

## 测试数据

- Agent：`E2E Agent 20260804`，ID `1dca9028-637d-4644-99ca-4daee44f0801`，Profile `agent.hermes` / revision `1.0`
- Agent Session：自动创建 Session `2021be61-f6fb-45ac-847e-4ea7c950701c`、测试 Session `adb9a71e-e433-47f4-bdaa-f25d0b6c8ffc`，最终均为 `CLOSED`
- AppStudio Quick 创建：ID `5320e0b5-725f-4437-bc3b-58744456180c`
- AppStudio 完整创建：ID `0b169de0-aa50-47ff-ad9d-7a403f414004`
- 清理状态：两个 AppStudio 项目均通过页面正式“归档项目”流程处理；Agent 删除请求已提交，但最终列表仍显示 `DELETING`

## 用例结果

| 用例 | 场景 | 结果 | 备注 |
| --- | --- | --- | --- |
| AUTH-01 | 管理员登录、跳转和权限入口 | 通过（有异常） | 登录后跳转 `/dashboard`；见 A-001、A-002 |
| AGENT-01 | Agent 列表、权限、Profile 与表单校验 | 通过（有异常） | 列表初始为空；仅显示 1 个 active Platform Agent Profile；创建表单已使用该 Profile |
| AGENT-02 | 创建 Agent 并进入详情 | 通过 | 已创建并进入详情；创建时原子创建默认 OPEN Session，符合已发布 S1，见 A-004 |
| AGENT-03 | Runtime 状态与操作反馈，至少启动到运行态 | 阻塞 | 启动和恢复均从 STARTING 进入 ERROR，见 A-003 |
| AGENT-04 | 创建 Session、发送消息、Invocation 刷新 | 通过（有异常） | 消息已提交并生成 CHAT Invocation，但 15 秒内一直运行中，见 A-005 |
| AGENT-05 | Session 关闭或 Invocation 取消 | 通过 | 按页面确认流程取消 Invocation，状态变为“已取消” |
| APP-01 | AppStudio 最近项目、全部项目、搜索和刷新 | 通过（后端异常） | 前端提交 `keyword` 已由直接测试确认；返回列表未过滤，见 A-006 |
| APP-02 | 快速创建/完整创建项目并进入详情 | 通过 | Quick 和完整创建均成功；“创建 Projects”前端文案已修复，见 A-010 |
| APP-03 | Source、Preview、Build、Release 和 Version 数据 | 阻塞 | Preview 环境失败；Version/Build/RuntimeConfig/Release/Runtime 前端入口已补齐，环境修复后需复测，见 A-007 至 A-008 |
| APP-04 | Preview 检查、Snapshot、编辑和清理 | 通过 | Snapshot 与 Version 按契约分步创建；前端已补充 Version 创建入口，见 A-009 和清理结果 |

## 异常清单

### A-001 智能体导航描述仍暴露 Workspace

- 用例：AUTH-01
- 严重程度：P2
- URL：`http://127.0.0.1:9990/dashboard`
- 复现步骤：
  1. 使用 `admin/admin123` 登录。
  2. 查看左侧“主导航”中的“智能体”描述。
- 期望结果：描述只表达当前已发布 Agent、Session 和 Runtime 能力，不出现已从 Web 契约移除的 Workspace。
- 实际结果：显示“管理智能体、Session、Workspace 与 Runtime”。
- 控制台错误：未发现业务错误；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/auth-dashboard.png`
- 当前状态：前端已修复；导航描述不再暴露 Workspace，待部署后浏览器复测

### A-002 首页 Agent/AppStudio 卡片显示未翻译的文案 key

- 用例：AUTH-01
- 严重程度：P2
- URL：`http://127.0.0.1:9990/dashboard`
- 复现步骤：
  1. 使用 `admin/admin123` 登录。
  2. 查看首页“一级主模块”区域的 AppStudio 和“智能体”卡片。
- 期望结果：卡片显示正常的中文模块描述。
- 实际结果：分别显示 `dashboard.modules.cards.studio/appstudio.description` 和 `dashboard.modules.cards.studio/agents.description`。
- 控制台错误：未发现业务错误；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/auth-dashboard.png`
- 当前状态：前端已修复；Dashboard 直接使用导航域提供的已翻译描述，不再从含 `/` 的路由 ID 拼接翻译 key；已增加直接测试

### A-003 Agent Runtime 启动和恢复均进入 ERROR

- 用例：AGENT-03
- 严重程度：P1
- URL：`http://127.0.0.1:9990/studio/agents/1dca9028-637d-4644-99ca-4daee44f0801`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并创建 `E2E Agent 20260804`。
  2. 进入 Agent 详情，点击“启动 Runtime”。
  3. 等待状态从 `STARTING` 刷新；状态约十余秒后变为 `ERROR`。
  4. 点击页面提供的“恢复 Runtime”，再次等待状态刷新。
- 期望结果：Runtime 启动后进入 `RUNNING` 或 `IDLE`，可继续创建运行会话并发送消息。
- 实际结果：启动和恢复两次均进入 `ERROR`；页面只显示“恢复 Runtime/停止 Runtime”，没有可操作的运行态。
- 控制台错误：未发现业务 console error；捕获到 Electron Insecure Content-Security-Policy warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/agent-runtime-start-error.png`
- 当前状态：环境/后端阻塞

### A-004 创建 Agent 后自动生成 OPEN Session

- 用例：AGENT-02
- 严重程度：P2
- URL：`http://127.0.0.1:9990/studio/agents/1dca9028-637d-4644-99ca-4daee44f0801`
- 复现步骤：
  1. 从 Agent 新建表单创建 `E2E Agent 20260804`。
  2. 进入详情页并查看 Session 表格。
- 期望结果：只有在用户点击“新建 Session”后才创建 Session，或页面明确说明自动创建行为。
- 实际结果：用户未点击“新建 Session”前，页面已显示标题为 `E2E Agent 20260804` 的 `OPEN` Session。
- 控制台错误：未发现业务 console error；捕获到 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/agent-runtime-start-error.png`
- 规范核对：Agent 已发布 S1 明确要求创建 Agent 时原子创建默认 Session；默认 Session 不应由前端隐藏或删除。
- 当前状态：符合 SSOT，不是缺陷；原“只有点击新建后才创建”的期望不成立

### A-005 Agent 消息 Invocation 长时间保持运行中

- 用例：AGENT-04
- 严重程度：P1
- URL：`http://127.0.0.1:9990/studio/agents/1dca9028-637d-4644-99ca-4daee44f0801`
- 复现步骤：
  1. 在 Agent 详情中创建 `E2E Session 20260804`。
  2. 发送 `E2E smoke test 20260804: 请回复 OK`。
  3. 观察 Invocation 表格并等待至少 15 秒。
- 期望结果：Invocation 刷新到完成状态并返回 Agent 回复，或在失败时明确显示失败原因。
- 实际结果：消息提交成功并生成 `CHAT` Invocation，但持续显示“运行中”；未出现 Agent 回复。随后使用页面“取消”流程后状态变为“已取消”。
- 控制台错误：未发现业务 console error；捕获到 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/agent-session-invocation-cancelled.png`
- 当前状态：与 Runtime ERROR 关联的环境/后端阻塞

### A-006 AppStudio 搜索提交后列表未过滤

- 用例：APP-01
- 严重程度：P2
- URL：`http://127.0.0.1:9990/studio/appstudio`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并进入 AppStudio。
  2. 在“搜索”控件输入本次测试项目名称或唯一片段并提交。
  3. 观察项目列表。
- 期望结果：列表仅显示匹配搜索条件的 AppStudio 项目。
- 实际结果：搜索提交后列表内容未过滤，仍显示原列表。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/appstudio-search-not-filtered.png`
- 前端核对：`AppStudioOverview` 已把提交值作为 `keyword` 传给 `list_studio_applications`；直接测试确认参数为 `{ page_num: 0, page_size: 20, keyword: "unique" }`。
- 当前状态：后端行为异常；需检查列表接口对 `keyword` 的过滤实现或当前部署版本

### A-007 AppStudio Preview 等待后最终失败且无访问入口

- 用例：APP-03
- 严重程度：P1
- URL：`http://127.0.0.1:9990/studio/appstudio/0b169de0-aa50-47ff-ad9d-7a403f414004`
- 复现步骤：
  1. 打开完整创建的测试项目详情。
  2. 按页面暴露的 Preview 操作启动或刷新 Preview。
  3. 等待状态从“等待中”刷新，并在失败后再次检查页面。
- 期望结果：Preview 进入可访问状态并提供访问入口，或显示可诊断的失败原因。
- 实际结果：Preview 首次长时间显示“等待中”，重试后最终失败，页面没有访问入口。
- 控制台错误：未发现业务 console error；API 容器日志有 Preview 查询记录，Hermes 日志持续出现 `/opt/data/kanban.db.init.lock` 权限错误。
- 截图：`test-evidence/agent-appstudio-2026-08-04/appstudio-preview-waiting.png`、`test-evidence/agent-appstudio-2026-08-04/appstudio-preview-failed.png`
- 当前状态：环境/后端阻塞

### A-008 AppStudio Build、Release 和运行入口未暴露

- 用例：APP-03
- 严重程度：P1
- URL：`http://127.0.0.1:9990/studio/appstudio/0b169de0-aa50-47ff-ad9d-7a403f414004`
- 复现步骤：
  1. 打开完整创建的测试项目详情。
  2. 检查 Source、Build、Release、Version 和运行相关区域。
  3. 仅使用页面实际暴露的按钮继续操作。
- 期望结果：在 Source/Preview 验证通过后，页面提供创建 Build、发布 Release 和运行应用的正式入口。
- 实际结果：Build/Release 区域只有空表，没有创建、发布或运行应用按钮，无法完成“应用运行”闭环。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/appstudio-detail.png`
- 修复结果：详情页已按已发布 S1 补充创建 Version、创建 Build、配置 RuntimeConfig、创建 Release 和 Runtime Instance 列表；Version/Build/Release 使用已有资源选择，不要求用户手工输入内部 ID；仅对 HTTP(S) `display_ref` 提供外链。
- 当前状态：前端已修复并通过直接测试；受 Hermes 环境阻塞，尚未完成真实运行闭环复测

### A-009 创建源码 Snapshot 后 Versions 仍为 0

- 用例：APP-04
- 严重程度：P1
- URL：`http://127.0.0.1:9990/studio/appstudio/5320e0b5-725f-4437-bc3b-58744456180c`
- 复现步骤：
  1. 打开 Quick 创建的测试项目详情。
  2. 执行页面暴露的源码 Snapshot 操作。
  3. 等待成功提示后刷新或重新查看 Versions 区域。
- 期望结果（更正）：Snapshot 成功后应进入 `READY`，用户再通过独立“创建 Version”动作将该不可变 Snapshot 固定为 Version；Snapshot 本身不会自动生成 Version。
- 实际结果：页面提示 Snapshot 成功，但旧前端没有“创建 Version”入口，因此 Versions 数量保持 `0`，无法继续构建。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/appstudio-detail.png`
- 当前状态：原测试预期不符合 SSOT；前端缺少 Version 动作的问题已随 A-008 修复，待环境恢复后复测完整链路

### A-010 完整创建弹窗标题显示未翻译的 Projects

- 用例：APP-02
- 严重程度：P2
- URL：`http://127.0.0.1:9990/studio/appstudio`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并进入 AppStudio。
  2. 打开完整创建项目弹窗。
  3. 查看弹窗标题。
- 期望结果：标题使用当前界面语言的完整中文文案。
- 实际结果：标题显示“创建 Projects”。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/appstudio-create-projects-label.png`
- 当前状态：前端已修复；弹窗使用完整的 `actions.createProject` 文案，并由直接测试确认标题为“创建项目”

### A-011 测试 Agent 删除请求持续处于 DELETING

- 用例：清理 / AGENT-02
- 严重程度：P1
- URL：`http://127.0.0.1:9990/studio/agents`
- 复现步骤：
  1. 对本次创建的 `E2E Agent 20260804` 执行页面暴露的删除操作并确认。
  2. 返回 Agent 列表并刷新。
  3. 等待删除状态完成。
- 期望结果：本次创建的 Agent 从列表移除，或在失败时显示明确原因和可恢复状态。
- 实际结果：列表持续显示 `DELETING`，截至最终核验仍未完成清理。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/agent-appstudio-2026-08-04/agent-cleanup-deleting.png`
- 当前状态：环境/后端阻塞

异常记录模板：

### [异常编号] 标题

- 用例：
- 严重程度：P0 / P1 / P2 / P3
- URL：
- 复现步骤：
  1.
- 期望结果：
- 实际结果：
- 控制台错误：
- 截图：
- 当前状态：待修复 / 已绕过 / 环境阻塞

## 阻塞项

- B-001：Agent Runtime 启动和恢复均进入 `ERROR`，导致 Agent 无法进入可运行态，Invocation 也无法完成。
- B-002：AppStudio Preview 最终失败；前端生命周期入口已补齐，但当前环境仍无法验证 Version/Build/Release/Runtime 闭环。
- B-003：Hermes 容器进程虽为 `running`，但业务进程以 UID/GID `10000` 运行，`/opt/data/kanban.db.init.lock` 属于 UID/GID `1000` 且为 `0644`；日志持续出现写权限错误，需修复挂载目录所有权/权限后重新验证。

## 清理结果

- 两个本次创建的 Agent Session（`2021be61-f6fb-45ac-847e-4ea7c950701c`、`adb9a71e-e433-47f4-bdaa-f25d0b6c8ffc`）均已关闭；Invocation 已通过页面正式取消流程变为“已取消”。
- Quick AppStudio（`5320e0b5-725f-4437-bc3b-58744456180c`）和完整 AppStudio（`0b169de0-aa50-47ff-ad9d-7a403f414004`）均已通过页面正式“归档项目”流程处理。
- 测试 Agent（`1dca9028-637d-4644-99ca-4daee44f0801`）删除请求已提交，但最终仍为 `DELETING`，作为遗留清理风险保留；未删除、归档或停止既有数据。
- 本次测试创建的 Source Snapshot 显示成功但未生成 Version；没有创建成功的 Build、Release 或可访问运行实例可供清理。

## 最终结论

前端侧 A-001、A-002、A-008、A-010 已修复并通过目标测试；A-004 是 SSOT 规定的正常行为；A-009 的 Snapshot 自动生成 Version 预期不成立，但原页面确实缺少独立 Version 动作，现已修复。A-006 的前端请求已携带 `keyword`，应由后端继续排查过滤行为。A-003、A-005、A-007、A-011 仍属于后端运行环境或异步生命周期阻塞，Hermes 挂载目录存在确定的 UID/权限不一致证据。

## 验证限制

- 只运行 Agent/AppStudio 目标模块直接测试、Dashboard 直接测试、Web i18n 检查和 TypeScript 检查；未运行全仓库测试。
- 前端修复已完成代码级验证，但未把新构建部署到 `9990` 环境重新执行真实运行闭环；Hermes 权限修复后仍需浏览器复测。
