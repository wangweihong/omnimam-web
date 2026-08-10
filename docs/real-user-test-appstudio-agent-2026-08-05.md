# AppStudio / Agent 真实用户页面复测异常记录

## 测试信息

- 日期：2026-08-05（Asia/Shanghai）
- 环境：`http://127.0.0.1:9990`
- 身份：`admin` 管理员账号（不记录密码）
- 测试方式：应用内浏览器，真实登录态和页面操作
- 模型目标：通过正常 UI 配置真实 DeepSeek Provider 并执行真实模型请求
- 密钥处理：测试使用用户提供的 API key，但密钥不写入仓库、页面快照或本文档

## 总体结论

完整闭环仍未通过。RBUG-001、RBUG-002、RBUG-004 和 RBUG-006 已完成修复复测，真实 DeepSeek Provider、模型同步、连接检测和 `assistant.default` 配置已通过，AppStudio Preview 已能稳定返回入口引用并记录健康诊断。2026-08-06 的新一轮页面复测确认：一句话新建项目不会产生源码 Revision，无法进入 Build；复用已有 Version 重试 Build 时，当前直接失败原因已变为运行节点缺少 `alpine:3.20` 镜像。Release、Runtime Instance 和最终应用访问仍无法继续。此前检查到的 Hermes 容器属于通用 `agent.hermes` 运行时，不能作为 AppStudio `agent.coding` / OpenCode 镜像选择的证据。

## 测试结果

| 编号 | 链路 | 状态 | 结果 |
| --- | --- | --- | --- |
| RT-001 | 退出旧普通用户会话并使用管理员登录 | 通过 | 从 `e2e_signup_20260805` 退出后，管理员登录成功进入 `/dashboard`，侧栏显示管理员入口。 |
| RT-002 | 打开用户模型页 | 通过 | 未配置默认模型时按合法空状态展示，不再把业务码 `120600` 渲染为 HTTP 请求失败。 |
| RT-003 | 添加真实 DeepSeek Provider | 通过 | Provider 类型可加载 `DeepSeek Official API`；已通过正常 UI 创建 Provider、同步并检测模型、保存 `assistant.default`。 |
| RT-004 | 创建 Agent | 通过 | 创建 `DeepSeek 真实链路 Agent 20260805` 成功，Profile 为 `agent.hermes` `1.0`，状态为就绪。 |
| RT-005 | 创建/进入 Session | 通过 | Agent 创建后生成 OPEN Session，可进入消息与 Invocation 页面。 |
| RT-006 | 发送真实 Agent 消息 | 失败 | 消息保存成功，但 Invocation 立即失败为 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`，没有模型回复或 AtomicTask。 |
| RT-007 | 创建 AppStudio 项目 | 通过 | 创建项目成功，项目 ID `4a2cbd8a-9e02-4387-b399-d007ebdeee4f`。 |
| RT-008 | 创建 Source Snapshot | 通过（缺陷复测） | 对 Revision `0` 的空源码请求不再提示成功，页面显示 `source revision is empty`；后端映射为 `ERR_APPSTUDIO_SNAPSHOT_INVALID (210601)`，且数据库未新增空 `READY` 快照。 |
| RT-009 | 创建 Version | 通过 | Version `1.0.0` 创建成功，页面显示 `Versions: 1`。 |
| RT-010 | 创建 Build | 失败 | Build `fade5990-92d4-4fdb-a36f-6036b8d93628` 两次尝试均失败。最近错误：`appstudio build artifact registration is unavailable: infrastructure output artifact identity is not verified by Asset Library`。 |
| RT-011 | 保存 Runtime Config | 通过 | Version `1.0.0`、环境 `Preview`、公开配置 `{}` 保存成功。 |
| RT-012 | 运行 Preview 检查 | 通过（缺陷复测） | 刷新后已有 Preview 显示访问入口；再次提交检查后 AtomicTask 成功，Preview 保持 `RUNNING`，并生成新的 `infra-endpoint://` 入口。 |
| RT-013 | 创建 Release 与 Runtime Instance | 阻断 | Build 失败后“创建 Release”持续禁用，Release 和 Runtime Instance 列表为空，无法完成发布与访问验证。 |
| RT-014 | 新建 DeepSeek AppStudio 项目并生成源码 | 失败 | 新项目 `0c6ede87-682e-403f-8a68-d871f873ff5a` 创建成功，Preview 可启动，但源码 Revision 始终为 `0`；创建源码快照返回 `source revision is empty`。 |
| RT-015 | 复用已有 Version 重试 Build | 失败 | Build `2b00979d-ebc7-4ea8-8d28-aa54749ca71d` 两次尝试均失败，Docker 返回 `No such image: alpine:3.20`。 |
| RT-016 | 通用 Hermes Agent 容器运行检查 | 异常（不归因 AppStudio Coding Agent） | 常驻 `hermes` 容器运行但无 healthcheck；4 个动态 `nousresearch/hermes-agent:v2026.8.3` 容器均以 exit code `111` 立即退出。该结果不代表 AppStudio `agent.coding` / OpenCode Runtime。 |

## 异常记录

### RBUG-001 未配置默认模型被展示为 HTTP 200 请求失败

- 页面：`/providers`
- 实际：页面同时展示业务错误 `default model is missing`、`HTTP 200` 和 `code 120600`。
- 影响：合法初始状态仍被显示为错误，且 Provider 管理界面处于失败态。
- 备注：与基线报告 `BUG-001` 同类，说明当前 `9990` 部署环境尚未体现前端修复或后端错误语义仍不匹配。
- 修复复测：通过。`/providers` 已将数值码 `120600` 和符号码 `ERR_DEFAULT_MODEL_MISSING` 作为未配置空状态处理。

### RBUG-002 Provider 类型下拉为空，无法配置 DeepSeek

- 页面：`/providers` 的“添加模型提供商”弹窗。
- 复现：点击“添加提供商”，再打开必填的“提供商类型”下拉。
- 实际：下拉列表为空，无 OpenAI-compatible、DeepSeek 或其他类型可选。
- 影响：无法通过正常 UI 输入并保存真实 API key，真实 DeepSeek 模型测试在前置配置阶段被阻断。
- 安全结果：由于必填类型无法选择，API key 未提交到应用。
- 修复复测：通过。Provider 类型目录可加载 `DeepSeek Official API`，真实 Provider 创建、模型同步、连接检测和默认模型保存均成功；API key 未写入仓库或测试报告。

### RBUG-003 Agent Invocation 任务不可用

- Agent：`DeepSeek 真实链路 Agent 20260805`
- 输入：`请只回复：DeepSeek 真实链路测试成功`
- 实际：消息计数变为 1，Invocation 状态为失败，错误码 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`，AtomicTask 为 `-`。
- 影响：Agent 页面可以保存用户消息，但无法进入 Task Center/Runtime/模型执行链路，也不会产生回复。
- 备注：与基线报告 `BUG-010` 一致，本轮管理员新建资源仍稳定复现。

### RBUG-004 Source Snapshot 成功提示与持久状态不一致

- 项目：`4a2cbd8a-9e02-4387-b399-d007ebdeee4f`
- 实际：点击后提示“源码快照已创建”，Version 弹窗显示摘要 `sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`，即空内容 SHA-256；页面 Revision 仍为 `0`，刷新后 Source Snapshot 显示 `-`。
- 影响：用户收到成功反馈，但没有可验证的生成源码，且页面刷新后的状态与刚创建时不一致。
- 修复复测：通过。部署 `omnimam/apiserver:codex-rbug4-20260805-amd64` 后再次点击“创建源码快照”，页面显示 `The Source Snapshot is incomplete or its digest validation failed.:source revision is empty`，没有成功提示，Revision 仍为 `0`、Source Snapshot 仍为 `-`。
- 持久化核对：点击前后 `studio_source_snapshots` 对该项目均为 1 条历史记录，`latest_created_at` 保持 `2026-08-05 08:55:53.944656+00`，未新增空 `READY` 快照。当前 UI 不展示数值码；`210601` 由已部署代码使用的已发布 `ERR_APPSTUDIO_SNAPSHOT_INVALID` 映射及聚焦回归测试确认。

### RBUG-005 AppStudio Build 产物注册失败

- Build：`fade5990-92d4-4fdb-a36f-6036b8d93628`
- AtomicTask：`1649d04d-de8a-4604-9102-fd150758f5b3`
- 执行函数：`appstudio.build.execute`
- 实际：Attempt 1、Attempt 2 均失败；最近错误为 `appstudio build artifact registration is unavailable: infrastructure output artifact identity is not verified by Asset Library`。
- 影响：没有 Artifact，Release 按钮禁用，Runtime Instance 无法创建，完整应用链路停止在 Build。

### RBUG-006 Preview 无访问入口且长期停留运行中

- 页面：项目详情 Preview 区域。
- 实际：提交 Preview 检查后状态从 `STOPPED` 变为等待中、运行中；多次刷新后仍为运行中，Revision 为 `0`，访问入口引用为 `-`。
- 影响：用户无法打开或验证生成应用；页面也没有给出超时、失败原因或关联任务入口。
- 修复复测：通过。部署 `omnimam/apiserver:codex-rbug6-20260805-amd64` 与 `omnimam/taskworker:codex-rbug6-20260805-amd64` 后刷新页面，已有 Preview 显示入口 `infra-endpoint://0824b7f3-94bb-49bd-ba17-3fed51f59dfe`。
- 新任务核对：再次提交 Preview 检查后，AtomicTask `955ac7fb-d7e2-4d72-84af-26cffc31311a` 为 `SUCCESS`；Preview `e79bb3fe-5000-4f23-8ca5-a4501ffdb10a` 为 `RUNNING`，入口为 `infra-endpoint://f8d8e507-3378-4632-b754-7dfd91f2939d`，Infrastructure runtime 为 `d90540c4-4d21-40cf-986c-90c94aea0db0`。
- 持久化核对：`studio_preview_runtimes.diagnostics_summary_json` 为 `{"health_status":"HEALTHY"}`，页面读取路径已返回受控的 `USER_ACCESSIBLE` / `READY` EndpointSummary。

### RBUG-007 一句话创建项目未触发真实模型源码生成

- 新项目：`0c6ede87-682e-403f-8a68-d871f873ff5a`
- 模型前置：DeepSeek Official API Provider 已启用，模型健康，默认助手模型为 `deepseek-v4-flash`。
- 实际：项目创建成功并显示就绪；运行 Preview 后状态为运行中且产生 `infra-endpoint://8157a050-456a-411e-8fd2-cf6f200550a0`，但应用源码 Revision 始终为 `0`，Source Snapshot 为 `-`。
- 错误：点击“创建源码快照”返回 `The Source Snapshot is incomplete or its digest validation failed.:source revision is empty`。
- 影响：新项目没有可验证源码，Version、Build、运行配置和 Release 均不可用；无法证明真实 DeepSeek 被用于项目应用构建。

### RBUG-008 Build 运行节点缺少固定运行镜像

- 复用项目：`4a2cbd8a-9e02-4387-b399-d007ebdeee4f`
- Build：`2b00979d-ebc7-4ea8-8d28-aa54749ca71d`
- AtomicTask：`53ef5658-4781-4b32-935f-2c5e795c9273`
- 实际：Attempt 1、Attempt 2 均失败；最近错误为 `docker api 404 Not Found: {"message":"No such image: alpine:3.20"}`。
- 主机核对：`docker image inspect alpine:3.20` 返回镜像不存在。
- 影响：没有生成 Artifact，创建 Release 按钮继续禁用，无法创建 Runtime Instance 或验证最终应用 URL。

### RBUG-009 通用 Hermes Agent 容器因只读 /run 无法启动（不等同于 AppStudio Coding Agent）

- 常驻容器：`hermes` 使用 `nousresearch/hermes-agent`，状态为 running、restart count 为 0，但没有配置 Docker healthcheck。
- 动态容器：当前可见的 4 个 `nousresearch/hermes-agent:v2026.8.3` 容器均为 exited，exit code 为 `111`，启动后约 0.1 秒退出。
- 日志：`s6-rmrf: fatal: unable to remove /run/s6: Read-only file system`，随后 `s6-overlay-suexec: fatal: child failed with exit code 111`。
- 影响：常驻容器运行不能代表 Hermes 业务健康；该异常不能直接解释 AppStudio Coding Agent 未生成源码，因为 SSOT 规定 AppStudio Coding Agent 使用 `agent.coding` / OpenCode 适配器。本轮尚未取得 AppStudio Coding Agent 的实际 Runtime 容器 ID 或镜像选择证据。

### RBUG-010 AppStudio Coding Agent 的实际 OpenCode Runtime 未被当前证据确认

- SSOT 约束：`agent.coding` 用于 AppStudio 应用开发，示例 Runtime Adapter 为 `opencode_compatible`；AppStudio 不应使用用户侧 `agent.hermes` 代替它。
- 主机现状：存在 `ghcr.io/anomalyco/opencode:1.18.13`，Entrypoint 为 `opencode`；当前容器列表未发现以该镜像创建的 AppStudio Coding Agent 容器。
- 影响：无法仅凭现有页面和 Docker 列表确认 AppStudio 是否实际启动了 OpenCode，也不能把 Hermes 容器异常归因到 AppStudio Coding Agent。需要 Agent Service/Task Worker 的 `agent.coding` Runtime 创建记录和 Infra Profile 解析结果。

## 创建的测试数据

- Agent：`DeepSeek 真实链路 Agent 20260805`
- Agent Session：创建时自动生成的 OPEN Session
- AppStudio 项目：`4a2cbd8a-9e02-4387-b399-d007ebdeee4f`
- AppStudio Version：`1.0.0`
- AppStudio Build：`fade5990-92d4-4fdb-a36f-6036b8d93628`
- Build AtomicTask：`1649d04d-de8a-4604-9102-fd150758f5b3`
- 本轮新 AppStudio 项目：`0c6ede87-682e-403f-8a68-d871f873ff5a`
- 本轮重试 Build：`2b00979d-ebc7-4ea8-8d28-aa54749ca71d`
- 本轮 Build AtomicTask：`53ef5658-4781-4b32-935f-2c5e795c9273`

上述资源用于问题复现，未删除或归档，以便后续从页面和服务日志继续排查。

## 推荐修复顺序

1. 修复 Provider 类型目录加载，并确认默认模型缺失按合法空状态处理。
2. 配置真实 DeepSeek Provider 和默认模型后，复测 Agent Invocation 是否仍返回 `ERR_AGENT_INVOCATION_TASK_UNAVAILABLE`。
3. 修复 AppStudio 源码生成/快照持久化，禁止对空内容快照显示成功。
4. 修复 Build Artifact 与 Asset Library 的可信身份注册。
5. Preview 访问入口和健康诊断已修复；待 Build 的 SSOT 冲突修正并完成 Artifact 注册后，继续 Release/Runtime Instance 复测。
6. 从 Agent Service/Task Worker 获取 AppStudio `agent.coding` Runtime 创建记录，确认实际 Runtime Profile、镜像、容器 ID 和 OpenCode Endpoint；不要用 `agent.hermes` 容器替代核验。
7. 在 Build 执行节点预置或允许拉取固定的 `alpine:3.20` 镜像，再重试 Build、Release、Runtime Instance 和最终访问 URL。
