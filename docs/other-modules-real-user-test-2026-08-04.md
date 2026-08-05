# 其他模块真实用户测试报告

## 测试信息

- 日期：2026-08-04
- 环境：`http://127.0.0.1:9990`
- 账号：`admin`（密码不写入报告）
- 测试方式：Codex in-app Browser，使用页面正式控件完成真实用户路径
- 目标模块：创作画布、应用平台、素材管理、任务中心、身份与访问、平台管理
- 关联报告：`docs/agent-appstudio-real-user-test-2026-08-04.md`
- 约束：不修改源码、API、类型、权限或 SSOT；不调用隐藏或未发布接口；不删除、归档或停止既有数据

## 容器与运行态核验

- `omnimam-frontend`、`omnimam-apiserver`、`omnimam-infraserver`、taskworker、notificationworker、`hermes` 均为 Docker `running`；前端 `9990 -> 80`，登录页返回 HTTP 200。
- `omnimam-infraserver`、Postgres、Conductor、Redis 正常或 healthy；API、worker 和 Hermes 未配置 Docker healthcheck，`Up` 只能证明进程存在，不能证明业务链路健康。
- Hermes 日志仍出现 `/opt/data/kanban.db.init.lock` 权限错误。该环境风险已在 Agent/AppStudio 报告中记录，本报告不重复归因到其他模块页面异常。
- 浏览器管理员会话有效；本轮页面未捕获业务 console error，浏览器仍有 Electron Insecure Content-Security-Policy warning。

## 测试数据与清理

- Canvas：创建 `E2E Canvas 20260804`，详情 ID 为 `1ffb5188-de77-4695-9862-72b1513618e9`；仅用于本轮测试，最后通过页面“删除画布”确认流程软删除。列表从 2 条回到 1 条，既有 `aa` 未触碰。
- Asset：创建 `E2E Asset 20260804`，完成查看和删除；回收站最终为 0 项。
- 任务中心、身份与访问、平台管理、应用平台未创建需要额外清理的测试数据。
- 未删除、归档或停止任何既有数据。

## 用例结果

| 用例 | 场景 | 结果 | 备注 |
| --- | --- | --- | --- |
| AUTH-OTHER-01 | 管理员登录、一级导航和权限入口 | 通过 | 六个目标模块入口可见并可进入 |
| CANVAS-01 | 画布领域概览、我的画布、创建和打开详情 | 通过 | 测试 Canvas 创建并成功进入编辑器 |
| CANVAS-02 | 节点目录、校验、保存、发布 | 阻塞 | 保存、校验和发布均暴露 `canvas node id is invalid`，见 A-001 |
| APP-PLATFORM-01 | 最近项目、查看全部、刷新和模块导航 | 通过 | 页面加载正常 |
| APP-PLATFORM-02 | 模板与能力选择、引擎能力加载 | 阻塞（有异常） | 模板无可选能力；引擎能力首次加载为空，刷新后出现 `seedance-byteplus`，见 A-002 |
| ASSET-01 | 素材列表、筛选、刷新和详情 | 通过 | 页面可加载，未操作既有素材 |
| ASSET-02 | 创建、查看、删除和回收站清理 | 通过 | `E2E Asset 20260804` 已清理，回收站为 0 |
| TASK-01 | 任务中心列表、状态和 Agent Runtime 任务详情 | 通过（有异常） | 详情页显示 Runtime endpoint 错误，见 A-003 |
| TASK-02 | 任务搜索和刷新 | 失败 | 搜索提交后列表未过滤，见 A-004 |
| IDENTITY-01 | 用户列表、搜索和状态筛选 | 失败 | 搜索输入不会过滤列表，见 A-005 |
| IDENTITY-02 | 注册申请、服务账号页面和文案 | 失败（有异常） | 页面暴露未翻译的 `identity.*` key，见 A-006 |
| PLATFORM-01 | 系统概览和只读运行信息 | 通过（有异常） | 版本和部署环境显示 `unknown`，见 A-008 |
| PLATFORM-02 | 审计日志、搜索和刷新 | 失败 | 搜索提交后列表未过滤，见 A-007 |

## 异常清单

### A-001 画布保存、校验和发布均报节点 ID 无效

- 用例：CANVAS-02
- 严重程度：P1
- URL：`http://127.0.0.1:9990/canvases/1ffb5188-de77-4695-9862-72b1513618e9`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并打开 `E2E Canvas 20260804`。
  2. 通过页面暴露的节点目录/快捷工具栏完成节点操作。
  3. 依次点击“保存”“校验”和“发布”，观察页面反馈。
- 期望结果：节点操作成功；画布可保存、校验通过并进入可发布状态。
- 实际结果：保存、校验和发布均返回或显示 `canvas node id is invalid`，无法完成画布业务闭环。
- 控制台错误：未发现业务 console error；页面 API/Toast 暴露上述业务错误，浏览器有 Electron CSP warning。
- 截图：
  - `test-evidence/canvas-applications-assets-2026-08-04/canvas-save-node-id-invalid.png`
  - `test-evidence/canvas-applications-assets-2026-08-04/canvas-publish-node-id-invalid.png`
- 当前状态：环境或后端契约阻塞

### A-002 应用平台模板无可选能力，能力列表首次加载为空

- 用例：APP-PLATFORM-02
- 严重程度：P1
- URL：`http://127.0.0.1:9990/applications/overview`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并进入“应用平台”。
  2. 打开模板或新建应用区域，查看可选能力。
  3. 进入能力相关区域并观察首次加载，随后按页面“刷新”操作重新加载。
- 期望结果：模板展示可用能力；能力列表首次加载即可稳定呈现，用户可以继续创建应用。
- 实际结果：模板没有可选能力；引擎能力首次观察为空，刷新后才出现 `seedance-byteplus`，能力加载存在不稳定表现。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/app-platform-template-capability-empty.png`
- 当前状态：模板创建被阻塞；能力首次空加载待环境或数据初始化确认

### A-003 任务中心 Agent Runtime 任务详情报 ready endpoint 无效

- 用例：TASK-01
- 严重程度：P1
- URL：`http://127.0.0.1:9990/task-center/atomic`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并进入任务中心。
  2. 打开列表中与 Agent Runtime 相关的任务详情。
  3. 等待任务详情加载并查看错误区域。
- 期望结果：任务详情展示有效的 Runtime endpoint、状态和可执行的后续操作。
- 实际结果：详情页显示 `agent runtime ensure returned an invalid ready endpoint`，无法确认 Runtime 的可用地址。
- 控制台错误：未发现业务 console error；页面/API 错误区域显示上述错误，浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/task-agent-runtime-detail-error.png`
- 当前状态：环境或后端阻塞；与 Agent Runtime 启动失败相关

### A-004 任务中心搜索提交后未过滤列表

- 用例：TASK-02
- 严重程度：P2
- URL：`http://127.0.0.1:9990/task-center/atomic`
- 复现步骤：
  1. 进入任务中心的原子任务列表。
  2. 在搜索框输入一个唯一片段并提交搜索。
  3. 对照搜索前后的列表内容和总数。
- 期望结果：列表仅显示匹配搜索条件的任务，总数和分页同步更新。
- 实际结果：搜索提交后列表仍显示原有内容，未按输入条件过滤。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/task-search-not-filtered.png`
- 当前状态：待修复

### A-005 身份与访问用户搜索提交后未过滤列表

- 用例：IDENTITY-01
- 严重程度：P2
- URL：`http://127.0.0.1:9990/identity/users`
- 复现步骤：
  1. 进入“身份与访问 / 用户”。
  2. 在用户搜索框输入唯一用户名或片段并提交。
  3. 观察用户列表、总数和分页。
- 期望结果：用户列表按关键词过滤，并保持状态筛选和分页一致。
- 实际结果：搜索提交后列表内容未过滤。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/identity-search-not-filtered.png`
- 当前状态：待修复

### A-006 注册申请和服务账号页面暴露未翻译的 identity key

- 用例：IDENTITY-02
- 严重程度：P2
- URL：`http://127.0.0.1:9990/identity/registration-applications`；`http://127.0.0.1:9990/identity/service-accounts`
- 复现步骤：
  1. 进入“身份与访问 / 注册申请”，查看页面标题、说明和空态/列表区域。
  2. 进入“身份与访问 / 服务账号”，查看同类文案。
- 期望结果：当前中文界面显示完整的中文标题、说明和状态文案。
- 实际结果：页面出现未翻译的 `identity.*` 文案 key，影响注册申请和服务账号页面的可理解性。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/identity-registration-i18n-key.png`
- 当前状态：待修复

### A-007 平台审计日志搜索提交后未过滤列表

- 用例：PLATFORM-02
- 严重程度：P2
- URL：`http://127.0.0.1:9990/platform/audit-logs`
- 复现步骤：
  1. 进入“平台管理 / 审计日志”。
  2. 在搜索框输入一个唯一关键词并提交。
  3. 对照搜索前后的审计记录和总数。
- 期望结果：只显示匹配的脱敏审计记录，总数和分页同步更新。
- 实际结果：搜索提交后列表未过滤，仍保留原列表内容。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/platform-audit-search-not-filtered.png`
- 当前状态：待修复

### A-008 平台概览版本和部署环境显示 unknown

- 用例：PLATFORM-01
- 严重程度：P2
- URL：`http://127.0.0.1:9990/platform/overview`
- 复现步骤：
  1. 使用 `admin/admin123` 登录并进入系统概览。
  2. 查看平台名称、版本、部署环境和部署模式字段。
  3. 点击页面“刷新系统概览”后再次查看。
- 期望结果：版本和部署环境显示当前实际运行信息，刷新后保持一致。
- 实际结果：版本和部署环境均显示 `unknown`；其他只读信息可加载。
- 控制台错误：未发现业务 console error；浏览器有 Electron CSP warning。
- 截图：`test-evidence/canvas-applications-assets-2026-08-04/platform-overview-unknown.png`
- 当前状态：待修复或环境配置缺失

## 阻塞项

- B-OTHER-001：画布节点 ID 校验错误，保存、校验和发布均无法完成。
- B-OTHER-002：应用平台模板没有可选能力，能力首次加载还存在空结果，阻断稳定创建路径。
- B-OTHER-003：任务中心无法提供有效 Agent Runtime ready endpoint，和 Agent Runtime 错误相互印证。
- B-OTHER-004：任务、身份用户、平台审计的搜索能力均未生效。
- B-OTHER-005：平台版本和部署环境未返回有效信息；Hermes 文件权限错误属于关联环境风险。

## 清理结果

- `E2E Canvas 20260804` 已通过页面正式删除流程软删除；既有 `aa` 保留。
- `E2E Asset 20260804` 已通过页面删除流程清理；回收站最终为 0 项。
- 本轮其他模块未创建需要保留或额外删除的数据。

## 最终结论

管理员登录、目标模块一级导航、列表加载和素材管理闭环可用；画布的节点操作、应用平台模板能力、Agent Runtime 任务详情以及多处搜索和本地化存在异常。容器进程处于 `running` 不足以证明业务健康，Hermes 权限错误和 Agent/AppStudio Runtime/Preview 阻塞仍需环境或后端处理后复测。

## 验证限制

- 只使用页面实际暴露的控件和正式流程；不调用隐藏或未发布 API。
- 不运行全仓库测试；本报告仅记录目标模块直接浏览器手工验证和容器只读核验。
- 未对既有数据执行删除、归档或停止；测试数据只使用日期前缀并在本轮清理。
