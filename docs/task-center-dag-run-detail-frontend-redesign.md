# 任务中心 DAG 运行详情页前端改造

## 1. 文档信息

- 适用页面：`/task-center/dags/:resourceId`
- SSOT 基线：`spec-v1.7.3`，commit `4949983e76c5f15448e1b94d9260c93fb2a55ad5`
- 产品依据：Task Center S1、OpenAPI、errors、permissions 和领域架构
- UI 依据：`web/AGENTS.md` 与 OmniMAM Design System
- 文档状态：已实施

## 2. 背景与目标

旧页面以基础字段、简易节点卡片、子任务表格和原始 JSON 为主体，不能直接表达依赖、并行、汇聚和当前活跃路径。

改造后的详情页采用全宽运行工作台，优先回答以下问题：

1. DAG 当前运行到哪个节点。
2. 节点之间如何依赖、并行和汇聚。
3. 哪些节点成功、运行、阻塞、失败或跳过。
4. 选中节点的输入、输出、Attempt、错误和制品是什么。
5. 失败时从哪个节点开始排查。

本次不嵌入 Conductor 或其他开源产品前端，不增加 Task Center 未发布的业务状态、操作或接口。

## 3. 当前契约边界

`spec-v1.7.3` 已支持：

- DAG 节点、边、总体状态、进度和任务计数。
- DAG 子 AtomicTask 分页查询与 `node_key` 过滤。
- AtomicTask 状态、进度、时间、Attempt 数、最近错误和结构化输出。
- AtomicTask Attempt 历史、权限裁剪 executor、日志 cursor/筛选/下载。
- DAG 规范化持久事件和精确时间线区段。
- `DAGTaskGroupDetail.execution_nodes` 节点执行摘要。
- Artifact 与 AssetRepresentation 小型引用及 Artifact 一跳可读摘要。
- DAG 取消和整体重跑。
- 用户级 SSE 状态变化通知。
- AtomicTask、TaskGroup、DAGTaskGroup、TaskSchedule 及 retry、owner、target、schedule source、timeline 一跳摘要的服务端 `name_i18n`。

Web 只使用上述已发布能力，不读取 Conductor payload、Worker 内部标识、Asset Library 私有表或永久内容 URL。DAG OpenAPI 与权限文件已统一使用 `task.group.operate`。

系统名称按当前 UI locale 从 `name_i18n` 选择；映射缺失时回退原 `name`。Web 不根据 functionRef、systemKey、创建者或名称文本推断翻译，用户自定义名称和旧数据保持原样。

## 4. 页面结构

```text
任务中心 / DAG 运行 / {DAG 名称}                 [返回] [取消/重跑] [更多]
状态 · 来源 · Run ID · 创建时间
成功 / 运行 / 阻塞 / 失败 / 跳过 / 进度 / Attempt / 制品

[执行图谱] [任务列表] [时间线] [运行数据]

┌───────────────────────────────┬────────────────────┐
│ 搜索 / 状态 / 异常路径 / 布局 │ 节点检查器         │
│                               │ 概览/事件/日志     │
│ DAG 只读图谱                  │ Attempt / 制品     │
└───────────────────────────────┴────────────────────┘
```

- 页面内容最大宽度为 `1680px`。
- 桌面端检查器默认约 `400px`，可调整并折叠。
- 窄屏下检查器覆盖主工作区，不压缩图谱到不可用宽度。
- 页面标题只出现一次；完整 ID、project、namespace 和运行时定义放入“更多信息”。
- 状态汇总使用紧凑信息条，不使用独立指标卡。

## 5. 图谱与节点

- 使用 `@xyflow/react` 只读渲染，禁止拖动节点和创建连线。
- 使用 ELK layered 布局，支持横向和纵向方向。
- 节点固定约 `240 x 112px`，避免状态和进度变化造成布局抖动。
- 节点展示名称、functionRef、状态、进度、耗时、当前 Attempt 和输出数量。
- `PENDING/BLOCKED/READY/RUNNING/RETRYING/CANCEL_REQUESTED/SUCCESS/FAILED/CANCELED/TIMEOUT/SKIPPED` 同时使用图标、文字和语义色。
- 等待依赖使用虚线；满足依赖使用实线；当前活跃路径使用单条动画线；失败到跳过使用错误虚线。
- 选中节点后高亮直接上下游并弱化无关节点。
- 动态 fan-out 节点以聚合节点展示；当前契约未提供嵌套 TaskGroup 或子流程，前端不得伪造。

## 6. 视图与检查器

### 执行图谱

提供节点搜索、状态筛选、异常路径、适应视图、缩放和布局方向切换。查询和视图状态写入 URL。

### 任务列表

遵守详情页列表规范，列顺序为：序号、节点、状态、依赖、进度、Attempt、执行时间、输出和操作。点击行同步选中检查器。

### 时间线

使用服务端 `DEPENDENCY_WAIT/QUEUE_WAIT/RUNNING/RETRY_WAIT` 规范化区段；动态 fan-out 的实际 AtomicTask 独立成行，`complete=false` 明确标识历史不完整。

### 运行数据

结构化展示 DAG input、output mapping 和 result；原始 JSON 作为辅助视图，不作为页面主体。

### 节点检查器

页签为概览、事件、日志、输入、输出、制品和 Attempt。最近错误在概览长期可见；事件按节点/任务/Attempt 过滤，日志支持关键字、级别、来源、顺序、cursor 翻页和下载。SSE 仍只负责查询失效，不替代持久任务历史。

## 7. 权限、状态与操作

- 页面入口和操作使用 `/api/v1/me` 返回的权限。
- DAG 读取、取消和重跑统一使用 `task.group.operate`。
- 非终态 DAG 允许取消；`FAILED/CANCELED/TIMEOUT` 允许创建新的 DAG 重跑资源。
- 不提供“重试失败节点”，因为 AtomicTask 手动重试会创建独立任务，不能改写原 DAG 历史。
- 危险操作继续使用公共 `ConfirmDialog`。
- SSE 只触发事实查询失效，不作为页面业务事实源。

## 8. 前端组件与数据流

- `DAGRunWorkbench`：页面视图和 URL 状态编排。
- `DAGExecutionGraph`：React Flow 图谱、布局和视口交互。
- `DAGNodeCard`：固定尺寸节点及状态表达。
- `DAGNodeInspector`：选中节点下钻信息。
- `DAGExactTimeline`：服务端规范化节点与 Attempt 时间区段。
- `DAGNodeEventsPanel`：节点持久事件分页与筛选。
- `DAGAttemptLogsPanel`：Attempt 日志筛选、cursor 和下载。
- `ReadOnlyCodeViewer`：输入、输出和 JSON 的只读代码视图。

TanStack Query 管理 DAG、全部子任务、选中任务的 Attempt、事件、日志和时间线。组件状态使用 URL 与 React state，不引入 Zustand。ELK 布局在 Web Worker 中执行，失败时回退到确定性的分层排列。

## 9. 加载、空状态与异常

- DAG 基础详情失败时展示页面阻断错误。
- 子任务、Attempt、事件、日志、时间线和输出局部失败时只影响对应视图或检查器。
- 节点/边结构非法时保留运行信息和任务列表，禁用图谱与重跑。
- 没有选中节点时，检查器展示明确空状态。
- 失败 DAG 首次进入时优先选择失败节点；URL 已指定节点时尊重 URL。
- Artifact 和 Representation 不可见时保留原始引用，不推断资源存在性或状态。

## 10. 实施与验收

1. 调整详情页布局规则并建立本文档。
2. 实现全宽工作台、图谱、检查器、任务列表、精确时间线和运行数据。
3. 补充中英文文案、纯函数测试和组件测试。
4. 执行 typecheck、Vitest、i18n 校验和生产构建。
5. Pin `spec-v1.7.3` 并生成客户端，接入事件、日志、精确时间线、executor、Artifact 摘要和服务端系统名称映射。

本次不执行 Playwright、浏览器 E2E、截图自动化或超大 DAG 性能夹具。

验收标准：用户无需直接阅读原始 JSON，即可确定 DAG 当前状态、节点依赖、运行路径、失败节点、Attempt、输入输出和制品引用。

## 11. 设计决策记录

| 日期 | 决策 | 原因 |
| --- | --- | --- |
| 2026-07-22 | 移除详情页固定 20/80 规则 | 详情页布局应由业务复杂度决定，DAG 运行适合全宽工作台。 |
| 2026-07-22 | 事件、日志和时间线只使用 `spec-v1.7.2` 正式接口 | Web 不手写临时契约，也不以 SSE 替代持久历史。 |
| 2026-07-22 | 不做 Playwright 和超大 DAG 验证 | 本次范围聚焦实际运行详情交互和现有契约。 |
| 2026-07-22 | 不提供失败节点原地重试 | 现有手动重试语义会创建新资源，不改写原 DAG。 |
| 2026-07-23 | 系统任务名称只使用 `name_i18n` | `spec-v1.7.3` 将名称目录和参数解析收归 Server；Web 不再维护标识白名单或猜测用户名称。 |

## 12. 变更记录

| 日期 | 版本 | 内容 |
| --- | --- | --- |
| 2026-07-22 | 0.1 | 建立前端改造基线，记录已发布契约边界和实施方案。 |
| 2026-07-22 | 0.2 | 更新到 `spec-v1.7.2`，记录事件、日志、精确时间线、executor 与 Artifact 摘要实现。 |
| 2026-07-23 | 0.3 | 更新到 `spec-v1.7.3`，统一资源、节点、摘要和时间线的服务端多语言名称展示。 |
