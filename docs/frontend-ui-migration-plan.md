# OmniMAM Web 前端架构分析与 AI Native UI 迁移方案

> 分析基线：2026-07-15 当前工作区  
> 分析范围：`web/src/components`、`web/src/pages`、`web/src/styles`、`web/src/App.tsx`、路由与 CSS 方案  
> 目标定义：本文中的 “AI Native UI” 指视觉与组件体系现代化，不改变现有产品信息架构、URL、业务语义、权限语义或 API 契约。

## 当前迁移执行规则（2026-08-01）

`demo/new-laytou.html` 是当前迁移唯一视觉事实源。视觉冲突时以 Demo 为准，现有前端只保留业务逻辑、路由、API、权限、状态管理、表单和任务执行逻辑，不再作为样式参考。不得因 shadcn、Radix 或现有组件默认样式改变 Demo 的颜色、间距、字号、圆角、阴影、主题或响应式行为，也不得把 Demo 中不同层级的颜色合并为一个 Token。

迁移必须一次只处理一个全局布局、公共组件、页面、弹窗或页面区域。阶段 7 按用户最新指令优先迁移任务中心；每个领域内部按“领域概览 → 列表页 → 详情页 → 创建/编辑页 → 弹窗与抽屉 → 空状态 → 加载状态 → 错误状态”推进，完成一个领域后再进入下一个领域。本文后续旧阶段描述如与本节冲突，以本节和用户最新指令为准。

当前进度：通用领域页已收敛为共享 `DomainPage` 组件体系，包含 `DomainHero`、`DomainActions`、`SubmoduleGrid`、`DomainSummary` 和 `RecentContent`；素材库 `/assets`、创作画布 `/canvases/overview`、应用中心 `/applications/overview` 与任务中心 `/task-center` 已接入同一套结构和 CSS。任务中心概览只复用正式 `list_atomic_tasks` 数据和既有权限，不改变列表、详情与任务操作逻辑；当前契约不能支持的“今日完成”聚合保持不可用，不使用 Demo 假数据。App Shell 侧栏已按 Demo 拆分为两种信息架构：首页只显示权限可见的一级领域入口与领域解释，领域内显示返回主页、同领域子模块和跨领域快捷入口，不再使用首页分组展开或折叠态 flyout。任务中心后续必须按列表页、详情页、创建/编辑页、弹窗与抽屉、各类状态逐个迁移，不得在同一任务合并多个视觉单元。首页 PR 5.4“系统动态”已按 Demo 完成动态列表、状态点、时间信息和实时标签迁移；首页其他视觉单元保持不动。

列表系统阶段 1 已按 `demo/omnimam_table_system_examples_v6_demo.html` 落地到 `web/src/components/ui/list-system/`。共享层现已提供 ListPage、ListToolbar、ResultSummary、DataTable、SortableHeader、页内 SequenceColumn、BatchActionBar、RowActions、完整 Pagination 及 Loading/Empty/Error State；支持批量选择时列顺序为 `checkbox / 页内序号 / 业务字段 / 操作`，每页数量为 `20 / 50 / 100`，URL 与 API 的 `page_num` 保持 0-based，用户可见页码使用 1-based。阶段 2 的 `/task-center/atomic`、`/task-center/groups`、`/task-center/dags`、`/task-center/schedules`、`/applications/apps`、`/applications/engines`、`/applications/provider-capabilities`、`/applications/workflows` 与 `/applications/templates` 已完成接入：原子任务和应用列表的排序均在已加载页面内执行，`sort` / `direction` 只保存在 URL；调度计划、任务组、DAG、引擎列表和服务提供方能力保留正式契约的关键词/状态/类型/可用性服务端筛选，工作流和模板保留关键词服务端筛选，均使用标准行操作或行点击且不新增批量动作；应用、引擎、服务提供方能力、工作流和模板列表按正式契约保留服务端筛选且不显示选择列；工作流运行记录、服务提供方能力详情和模板详情/版本表继续使用原有局部表格。引擎选择器继续复用带选择能力的 `EngineInstanceTable`，其旧 CSS 已标记为 `LEGACY`，仅保留给未迁移消费者。旧 `list.tsx` 与 Legacy 列表 CSS 继续作为其他未迁移页面的兼容路径。

## 1. 执行摘要

当前前端是一个 React 18 + Vite 6 + React Router 6 的单页应用。整体采用“单一应用壳层 + 页面级功能模块 + 全局 CSS”的结构，功能已经自然分成三类：管理后台、AI 工作空间和无限画布。

现有架构可以继续演进，不需要重写业务逻辑或路由；但 UI 基础设施需要系统性重建。主要问题不是框架落后，而是页面组件过大、公共组件覆盖率低、全局 CSS 体积和耦合度高、设计令牌不足。`AIChat.tsx`、`ApplicationPlatform.tsx`、`CanvasEditor.tsx` 等文件同时包含数据请求、状态、交互、弹窗和大量局部组件，增加了视觉统一和增量维护的成本。

建议渐进引入 Tailwind CSS + shadcn/ui：先建立语义令牌和基础组件，再按“管理后台 → AI 工作空间 → 无限画布外围 UI”的顺序迁移。Canvas 的坐标、缩放、节点尺寸等运行时样式继续由内联样式表达，不强行转换为 Tailwind utility。

## 2. 当前技术栈与启动链路

| 层级 | 当前实现 | 说明 |
| --- | --- | --- |
| UI 框架 | React 18.3 | 函数组件与 Hooks |
| 构建工具 | Vite 6 | 开发服务器端口 `9990`，代理 `/api/v1` 到本地后端 |
| 语言 | TypeScript 5.7 | `strict`、`isolatedModules`、`noEmit` |
| 路由 | React Router DOM 6.28 | `BrowserRouter` + JSX `Routes` |
| 图标 | Lucide React | 各主要页面统一使用，体系一致性较好 |
| 画布相关依赖 | `@xyflow/react`、`@dagrejs/dagre` | 已声明依赖；当前页面代码未直接引用 |
| 媒体处理 | `gifuct-js` | 素材页用于 GIF 帧解析 |
| CSS | 原生全局 CSS | 无 CSS Modules、CSS-in-JS、Tailwind 或组件主题系统 |
| API | `src/shared/api` | 页面直接调用共享 API client 与生成 client |

启动链路如下：

```mermaid
flowchart LR
  Entry["main.tsx"] --> Strict["React.StrictMode"]
  Strict --> Toast["ToastProvider"]
  Toast --> Router["BrowserRouter"]
  Router --> App["App"]
  App --> Me["加载 /api/v1/me 能力"]
  Me --> Shell["侧边栏 + Main Shell"]
  Shell --> Routes["Routes 页面渲染"]
```

`App.tsx` 当前同时负责：

- 加载当前用户、权限和 FeatureFlag，并处理应用启动 loading/error。
- 定义导航信息、导航权限、分组展开和侧栏折叠行为。
- 定义全部路由、重定向和页面权限属性透传。
- 提供整个产品的应用壳层。

这在当前规模可运行，但职责已经过多。迁移时应拆成 App Shell、导航配置和路由配置，URL 与业务行为保持不变。

## 3. 当前目录与职责

```text
web/src/
├── main.tsx                       # React 入口、Toast 与 Router Provider
├── App.tsx                        # 用户能力、导航、应用壳层、路由
├── components/
│   ├── ApiErrorView.tsx           # 通用 API 错误展示
│   ├── ConfirmDialog.tsx          # 通用确认弹窗
│   ├── PageHeader.tsx             # 页面标题和动作区
│   ├── StatusBadge.tsx            # 状态标签
│   └── ToastViewport.tsx          # Toast Provider、hook 与视图
├── pages/
│   ├── Dashboard.tsx              # 工作台
│   ├── Assets.tsx                 # 用户素材工作空间
│   ├── AIChat.tsx                 # AI 对话工作空间
│   ├── ApplicationPlatform.tsx    # 应用、模板、引擎和模板详情
│   ├── TaskCenter.tsx             # 任务列表与运行详情
│   ├── Providers.tsx              # 模型服务与默认模型管理
│   ├── Canvases.tsx               # 画布列表
│   └── CanvasEditor.tsx            # 无限画布编辑器
├── shared/
│   ├── api/                       # API client、生成类型和兼容层
│   ├── auth/                      # FeatureFlag 判断
│   └── index.ts                   # 共享出口
└── styles/
    ├── index.css                  # 唯一全局 CSS 入口与 Cascade Layer
    ├── fonts.css                  # 字体资源声明
    ├── tokens.css                 # 语义 Token
    ├── theme.css                  # 亮暗主题源值
    ├── base.css                   # reset 与文档基础样式
    ├── vendor.css                 # 第三方 CSS 包装入口
    ├── layout/
    │   └── index.css              # Shell、导航与 workspace 布局
    └── legacy/
        ├── components.css         # 历史共享与业务样式
        └── ai-chat.css            # 历史 AI Chat 样式
```

### 3.1 页面模块规模

| 模块 | 约行数 | 主要特征 | 架构风险 |
| --- | ---: | --- | --- |
| `Dashboard.tsx` | 54 | 纯展示，复用 PageHeader | 低 |
| `Canvases.tsx` | 172 | 列表、创建、导入导出 | 中 |
| `Assets.tsx` | 707 | 列表、上传、分片上传、预览、媒体解析 | 高 |
| `TaskCenter.tsx` | 923 | 列表和详情共存、分页排序、操作确认 | 高 |
| `Providers.tsx` | 1251 | 服务商、模型、默认配置与多种弹窗 | 高 |
| `ApplicationPlatform.tsx` | 1524 | 三个路由页面、表格、详情和多种表单弹窗 | 严重 |
| `AIChat.tsx` | 2341 | 对话、历史、模型选择、快捷短语、附件和导出 | 严重 |
| `CanvasEditor.tsx` | 2647 | 画布状态、几何交互、媒体编辑、工作流和多类面板 | 严重 |

问题集中在“路由页面即完整功能域”。页面直接持有大量 `useState`、请求函数、业务事件和局部 UI 组件，使视觉迁移容易触碰业务行为。迁移时应先抽视觉组件，再按功能区拆分，不应先重写状态逻辑。

## 4. 路由、导航与页面分类

### 4.1 路由矩阵

| URL | 页面/行为 | 导航门控 | 页面能力说明 | 分类 |
| --- | --- | --- | --- | --- |
| `/` | 重定向 `/dashboard` | 无 | 默认入口 | 管理后台 |
| `/dashboard` | `Dashboard` | 无 | 展示当前用户和能力摘要 | 管理后台 |
| `/assets` | `Assets` | `asset.read` | `asset.create` 决定写入能力 | AI 工作空间 |
| `/ai-chat` | `AIChat` | FeatureFlag `ai_chat_system` | 同一 FeatureFlag 决定可写 | AI 工作空间 |
| `/applications` | 重定向 `/applications/apps` | 应用平台权限集合 | 分组默认入口 | 管理后台 |
| `/applications/overview` | `ApplicationOverview` | 应用平台权限集合 | Demo 领域概览与现有子模块入口 | 管理后台 |
| `/applications/apps` | `ApplicationPlatform(applications)` | 应用平台权限集合 | 应用列表、详情和运行 | 管理后台 |
| `/applications/templates` | `ApplicationPlatform(templates)` | 模板或管理员权限 | 模板列表和创建 | 管理后台 |
| `/applications/templates/:templateId` | `ApplicationTemplateDetail` | 继承应用平台入口语义 | 模板详情 | 管理后台 |
| `/applications/engines` | `ApplicationEngines` | 引擎或管理员权限 | 执行引擎管理 | 管理后台 |
| `/task-center` | `TaskCenterOverview` | 任务中心权限集合 | Demo 领域概览与现有子模块入口 | 管理后台 |
| `/task-center/atomic`、`/groups`、`/dags`、`/schedules` | `TaskCenter` | 对应任务操作或调度权限 | 原子任务、任务组、DAG 与调度计划列表 | 管理后台 |
| `/task-center/:resourceType/:resourceId` | `TaskResourceDetail` | 继承任务中心入口语义 | 对应任务资源详情和操作 | 管理后台 |
| `/settings` | 重定向 `/providers` | 无独立入口 | 旧路径兼容 | 管理后台 |
| `/providers` | `Providers` | `provider.manage` | 同权限决定写入能力 | 管理后台 |
| `/canvases` | `Canvases` | `canvas.read` | 画布列表、创建和导入导出 | 无限画布 |
| `/canvases/:canvasId` | `CanvasEditor` | 继承画布入口语义 | 沉浸式画布编辑器 | 无限画布 |
| `*` | 重定向 `/dashboard` | 无 | 未匹配路径兜底 | — |

当前权限控制的主要 UI 边界在导航过滤和页面能力属性。路由本身没有统一的 Route Guard；用户直接输入 URL 时仍可挂载页面，最终安全边界依赖后端权限校验。这符合“前端隐藏不是安全边界”的规则，但迁移时应把导航可见性与路由访问体验统一封装，避免每个页面自行解释权限错误。

### 4.2 三类页面的边界

#### 管理后台

包含 Dashboard、Application Platform、Application Engines、Template Detail、Task Center、Task Run Detail 和 Providers。

共同特征：高密度信息、表格和列表、筛选分页、资源配置、详情检查、权限敏感操作。目标 UI 应强调快速扫描、清晰层级、稳定列宽、可追踪状态和一致的表单/弹窗模式。

#### AI 工作空间

包含 AI Chat 和 Assets。

AI Chat 是沉浸式对话工作区；Assets 是用户个人素材的浏览、上传、预览与管理工作区。两者应共享资产选择、附件、预览、搜索和反馈组件，但不需要合并路由或改造成单一聊天入口。

#### 无限画布

包含 Canvases 和 Canvas Editor。

Canvases 是画布资源入口，Canvas Editor 是高度交互的沉浸式编辑器。需要特别注意：当前 SSOT 明确指出 `workflow-canvas` 缺少正式 S1/S2，现有架构文档只能作为占位，不能据此新增业务对象、状态或契约。因此本文只规划视觉层、面板和工具栏迁移，不规划新画布能力。

## 5. 组件组织审计

### 5.1 公共组件复用矩阵

| 公共组件 | 当前职责 | 主要使用方 | 结论 |
| --- | --- | --- | --- |
| `ApiErrorView` | API 错误转用户可读信息 | App、Assets、Canvases、Application Platform、Providers、Task Center | 应保留并统一错误状态外壳 |
| `ConfirmDialog` | 通用确认、危险确认 | Application Platform、Providers、Task Center | 基础正确，应迁移为统一 Dialog primitive + Confirm pattern |
| `PageHeader` | 标题、描述、动作区 | 多数管理与资源页 | 应扩展 breadcrumb、loading 和紧凑变体，而非复制新组件 |
| `StatusBadge` | 状态文本和 tone | Application Platform、Task Center | 应将业务状态映射与视觉 Badge 分层 |
| `ToastViewport` | Provider、hook、Toast 列表 | App 入口及多个业务页 | 应保留业务调用接口，替换底层视觉实现 |

### 5.2 共享层迁移状态

以下模式已多次出现；基础列表系统已迁移，其余模式仍需继续收敛：

- Button、IconButton、Tooltip、DropdownMenu。
- Dialog、DialogActions、FormField、RequiredLabel。
- Input、Select、Textarea、Checkbox、Switch。
- List System 已完成共享层，业务页仍需逐页迁移：DataTable、页内序号列、选择列、SortableHeader、Pagination。
- List System 已完成列表专用 EmptyState、LoadingState、阻断错误状态；非列表场景继续复用现有状态组件。
- ResourceSelector、SearchField、FilterField。
- DetailLayout、MetadataList、JSON/Code block。

`ApplicationPlatform.tsx` 已出现 `ModalFrame`、`DialogActions`、`FormField` 等局部抽象，说明复用需求已经形成，但这些实现没有成为全局单一事实源。迁移时应优先提升现有成熟模式，不另建同义组件。

## 6. 当前 CSS 方案审计

### 6.1 组织方式

- `main.tsx` 只引入 `styles/index.css`，所有全局与第三方 CSS 由该入口统一编排。
- 浏览器 Cascade Layer 固定为 `theme / base / vendor / legacy / layout / components / pages / utilities`；Tailwind utility 保持最后。
- React Flow 与 video.js 默认样式只从 `styles/vendor.css` 进入 `vendor` layer。
- 未迁移规则集中在 `styles/legacy/components.css` 与 `styles/legacy/ai-chat.css`，不再由页面或组件直接引入。
- 新样式按 `fonts/tokens/theme/base/vendor/layout/components/pages` 所有权渐进迁移；当前仍依赖 Legacy 语义类名和页面前缀。
- Canvas 和菜单使用若干必要的运行时内联样式表达坐标、尺寸、缩放、裁切比例和动态网格。

### 6.2 量化结果

| 文件 | 行数 | 当前职责 |
| --- | ---: | --- |
| `styles/legacy/components.css` | 8,900 | 共享旧组件、业务域、页面和第三方覆盖 |
| `styles/legacy/ai-chat.css` | 1,496 | AI Chat 旧页面与组件规则 |
| **Legacy 合计** | **10,396** | 后续迁移预算基线，不得增长 |

统计用于说明维护趋势，不代表每一处数值都应机械替换。例如 Canvas 运行时几何值属于交互数据，不属于设计令牌。

### 6.3 CSS 风险清单

| 风险 | 级别 | 影响 | 建议 |
| --- | --- | --- | --- |
| 颜色、字号、间距、圆角和阴影大量硬编码 | High | 主题不一致，调整成本高 | 收敛为语义令牌，禁止新增随机值 |
| Legacy 文件仍同时承载共享组件、业务域和页面 | High | 修改一个页面可能影响其他页面 | 按共享组件或单一业务域逐步迁移，并同步删除旧规则 |
| 页面类复用依赖全局命名约定 | High | 隐式耦合，删除选择器风险高 | 新组件使用明确组件边界，旧 CSS 分阶段退役 |
| AI Chat 使用 `s0-` 前缀 | Medium | 暗示原型来源，命名难长期扩展 | 迁移后改为组件/功能语义，不保留阶段性命名 |
| 响应式断点分散 | Medium | 页面行为难统一 | 定义统一断点和布局模式 |
| 弹窗、表格、按钮存在多套页面实现 | High | 交互和可访问性不一致 | 统一到 primitive + pattern 两层 |
| 运行时内联样式与静态视觉混杂 | Low | 容易被误判为待清理样式 | 保留几何内联样式，仅迁移静态视觉 |

## 7. 设计系统评分

按 `design-system-audit` 的 100 分模型评估当前实现：

| 维度 | 得分 | 满分 | 说明 |
| --- | ---: | ---: | --- |
| Tokens | 17 | 20 | 已建立 foundation 与 surface/text/border/status/radius/shadow 业务语义层级；Legacy 采用率仍低 |
| Components | 10 | 20 | 已有 5 个公共组件，核心表格、表单、弹窗模式仍以内嵌实现为主 |
| Variants | 7 | 15 | `primary`、`danger`、状态 tone 已出现，但没有类型安全的统一变体 API |
| Naming | 7 | 10 | 多数名称可读；`s0-`、跨域借用 `task-*` 等命名降低长期可维护性 |
| Variables | 8 | 10 | foundation、theme、兼容别名所有权明确；Legacy 仍有业务局部变量与大量硬编码值 |
| Libraries | 5 | 10 | Lucide 和少量公共组件形成基础，但尚无稳定 UI library 层 |
| Icons | 5 | 5 | 基本统一使用 Lucide |
| Auto Layout | 4 | 5 | 大量使用 Flex/Grid；Canvas 的绝对定位属于领域需要 |
| Scalability | 3 | 5 | 可支撑当前约 10 个页面，扩展至 50+ 页面前需要组件与样式分层 |
| **总分** | **66** | **100** | **Refactor Needed（仅指设计系统层）** |

“Refactor Needed” 不表示重写应用。业务页面、路由和 API client 继续保留；
后续重点是让 UI primitives、业务 patterns 和 Legacy CSS 渐进消费已经建立
的设计 Token 与样式所有权。

## 8. Tailwind + shadcn/ui 适配结论

### 8.1 结论

适合引入，但必须渐进迁移，不适合一次性重写。

Tailwind 当前提供官方 Vite 插件，和现有 Vite 构建链兼容：[Installing Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite)。shadcn/ui 支持向既有 Vite 项目初始化，并将组件源码安装到项目中，适合 OmniMAM 对企业组件行为和源码可控性的要求：[shadcn/ui Installation](https://ui.shadcn.com/docs/installation)。

### 8.2 适合的原因

- 现有代码已经广泛使用 className，迁移心智模型接近。
- Tailwind 可以把 8px 间距、颜色、圆角、阴影和排版约束集中为令牌。
- shadcn/ui 提供可访问性基础和可编辑源码，便于对齐现有 ConfirmDialog、Toast 和表单规则。
- Lucide 是 shadcn/ui 常见图标选择，现有图标无需迁移到另一套体系。
- 可按组件逐个迁移，并让旧 `app.css` 与新样式在过渡期共存。

### 8.3 风险与约束

- 不直接运行全量初始化后批量替换页面；先确定 token 命名、CSS layer 顺序和 reset 影响。
- shadcn/ui 是组件源码起点，不是新的外部业务事实源；组件文案、权限和状态必须继续来自 SSOT 与现有业务逻辑。
- 不让 utility class 在大型页面中无限增长；重复组合收敛为 `components/ui` 或 `components/patterns`。
- Canvas 的 `left/top/transform/width/height` 等动态值保留为内联样式或 CSS variables。
- 旧全局选择器和 Tailwind preflight 共存时，要专项验证表单、按钮、SVG、列表和画布事件层。

## 9. 目标 UI 架构

```text
web/src/
├── app/
│   ├── AppShell.tsx               # Shell 与全局布局
│   ├── navigation.ts              # 导航、权限和 FeatureFlag 元数据
│   └── routes.tsx                 # 路由与重定向，URL 不变
├── components/
│   ├── ui/                         # shadcn 风格原子组件源码
│   │   ├── button.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── table.tsx
│   │   ├── toast.tsx
│   │   └── tooltip.tsx
│   └── patterns/                   # OmniMAM 企业业务模式
│       ├── confirm-dialog.tsx
│       ├── data-table-shell.tsx
│       ├── dialog-actions.tsx
│       ├── empty-state.tsx
│       ├── page-header.tsx
│       ├── resource-selector.tsx
│       └── status-badge.tsx
├── features/
│   ├── admin/                      # 应用、任务、模型管理的功能组件
│   ├── workspace/                  # AI Chat、Assets 的功能组件
│   └── canvas/                     # 画布静态 UI 与交互逻辑边界
├── pages/                          # 薄路由入口
└── styles/
    ├── tokens.css                  # 语义设计令牌
    ├── globals.css                 # reset、body、可访问性基础
    └── legacy.css                  # 迁移期旧样式，最终删除
```

该结构是迁移目标，不要求一次性移动所有文件。路由页面应逐步变薄，只负责组合 feature、读取路由参数和连接页面级数据。

### 9.1 令牌原则

- 使用语义名称：`background`、`foreground`、`surface`、`muted`、`border`、`primary`、`destructive`、`success`、`warning`。
- 建立 typography、spacing、radius、shadow 和 motion 层，不只迁移颜色。
- 间距以 8px 系统为主，允许 4px 半步用于图标与紧凑控件。
- 黑白图标优先，状态色只表达状态，不作为装饰。
- 资产相关界面优先保障预览、元数据、版本/来源关系、搜索和筛选的扫描效率。

### 9.2 两层组件模型

`components/ui` 只处理通用视觉、交互和可访问性；`components/patterns` 固化 OmniMAM 规则。例如：

- `Dialog` 是 primitive；`ConfirmDialog` 固化取消在左、确认在右和危险按钮语义。
- `Table` 是 primitive；List System 固化工具栏、批量栏、选择列、页内序号、搜索筛选和底部分页，范围摘要与总数只在底部分页展示。
- `Select` 是 primitive；`ResourceSelector` 固化资源名展示、搜索、分页和禁止手填 ID。
- `Badge` 是 primitive；`StatusBadge` 负责已知业务状态到视觉 tone 的映射。

## 10. 分阶段迁移方案

### Phase 1：基础设施与令牌

目标：引入 Tailwind 和 shadcn/ui 的必要基础，但不改变现有页面外观和行为。

- 接入 Tailwind Vite plugin，定义 CSS layer 顺序和语义 token。
- 建立 `cn`、基础 focus ring、字体、间距、圆角、阴影和状态色。
- 将现有 `:root` 变量映射到新 token，保留旧类正常工作。
- 选取 Button 与 Tooltip 做最小验证，确认 preflight 不破坏旧页面。

退出条件：构建通过；现有路由截图无非预期变化；新旧 CSS 可稳定共存。

### Phase 2：基础组件与企业模式

目标：建立单一 UI 事实源，先解决重复最高的组件。

- 优先迁移 Button、IconButton、Dialog、Toast、Input、Select、Textarea、Checkbox、Tabs、Tooltip、DropdownMenu。
- 建立 ConfirmDialog、DialogActions、FormField、RequiredLabel、PageHeader、StatusBadge。
- 使用已落地的 List System；后续按业务页迁移列定义、查询、筛选和动作，继续补齐共享 SearchField、FilterField。
- 保留现有组件出口或提供薄兼容层，避免一次性改完全部调用方。

退出条件：组件具备明确 variants、键盘行为、可访问名称和独立示例；不再新增页面私有的同义基础组件。

### Phase 3：按页面域迁移

目标：以低风险页面验证模式，再进入沉浸式工作区。

1. 管理后台：Dashboard → Task Center → Application Platform → Providers。
2. AI 工作空间：Assets → AI Chat。
3. 无限画布：Canvases → Canvas Editor 的 Shell、工具栏、菜单、面板和弹窗。

每迁移一个页面：先替换公共 pattern，再拆局部组件，最后删除该页面已无引用的旧 CSS。数据请求、权限判断和 API 调用不在同一变更中重写。

退出条件：所有现有 URL、权限可见性、业务操作和反馈语义不变；页面不再依赖跨域命名的样式类。

### Phase 4：收敛与删除 Legacy CSS

目标：完成设计系统层替换并降低长期维护成本。

- 使用引用检查和视觉回归结果删除无引用选择器。
- 将巨型页面按 feature 拆分，路由入口保持薄层。
- 移除 `s0-` 等阶段性前缀和跨域借用类名。
- 建立禁止随机颜色、重复 primitives 和新增全局页面样式的检查规则。

退出条件：`legacy.css` 清空或仅保留明确豁免；设计令牌和组件成为新 UI 的唯一来源。

## 11. 页面迁移重点

| 页面域 | 优先抽取 | 保持不变 | 特别验证 |
| --- | --- | --- | --- |
| 管理后台 | DataTable、Filter、Pagination、Form、Dialog、DetailLayout | URL、权限码、API、业务状态 | 表格序号、选择、分页、危险操作、阻断错误 |
| AI Chat | Composer、Message、ModelPicker、HistoryPanel、Attachment、ContextMenu | 流式消息、模型能力、话题和导出语义 | 生成中状态、键盘输入、浮层、窄屏布局 |
| Assets | AssetGrid、Preview、Upload、Metadata、Search | 个人资产边界、上传协议、引用摘要 | GIF/视频预览、分片上传、停止与错误恢复 |
| Canvas | Toolbar、Panel、Menu、Dialog、Node chrome | 几何状态、交互算法、保存/运行 API | 平移、缩放、框选、拖拽、连线、层级 |

## 12. 测试与验收

### 12.1 通用检查

- `npm run typecheck` 和 `npm run build` 通过。
- 所有现有 URL、重定向、浏览器前进/后退行为不变。
- 导航继续由 `/api/v1/me` 返回的 permission 和 FeatureFlag 驱动。
- 后端拒绝、页面阻断错误、弹窗提交错误和 Toast 的职责不变。
- 键盘 Tab 顺序、focus-visible、Escape、Enter 和屏幕阅读器名称可用。
- 320px、720px、900/920/980px 现有关键断点及桌面宽屏完成视觉回归。
- Dialog、Dropdown、Tooltip、Toast 和侧栏的 z-index 不互相遮挡。

### 12.2 管理后台场景

- 表格序号、checkbox、排序、筛选、分页和行内操作行为保持一致。
- 必填 `*`、字段顺序、资源选择器和 DialogActions 符合 `web/AGENTS.md`。
- 详情页保持约 20/80 静态区与业务区布局。
- 危险操作始终在菜单底部并经过统一确认弹窗。

### 12.3 AI 工作空间场景

- AI Chat 的消息流、生成中/停止、历史、模型选择、附件和导出可完整操作。
- Assets 的普通上传、分片上传、取消、自然语言搜索、预览、下载、重命名和删除无回归。
- 资产展示保持 asset-centric、metadata-first 和快速扫描原则。

### 12.4 无限画布专项回归

- 空白区域拖拽平移、滚轮缩放和 Fit All。
- Ctrl 框选、节点单选/多选、节点拖拽和 resize。
- 端口连线、待连接状态、连线悬浮和删除。
- 右键菜单、创建菜单、节点菜单和选择浮动工具条定位。
- Minimap、侧面板、工作流面板、图片编辑弹窗和输出 Lightbox 层级。
- 运行时 `left/top/transform/width/height` 计算值迁移前后保持一致。
- 保存、单节点运行、全画布运行、导入导出和资产登记请求不变。

## 13. 不在本次迁移范围

- 不新增或修改 API 路径、字段、错误码、权限码、FeatureFlag 或业务状态。
- 不改变现有 URL、导航产品语义或页面分类。
- 不把 AI Chat、Assets 和 Canvas 合并为一个新的统一入口。
- 不引入 workflow-canvas 新业务能力；等待正式 S1/S2 release。
- 不在样式迁移中重写 API client、状态管理或画布交互算法。
- 不为了使用 Tailwind 而消除必要的 Canvas 动态内联样式。

## 14. 最终建议

保留 React、Vite、React Router、Lucide、现有业务页面和 API 层；重建 UI 基础层。Tailwind 用于令牌和静态布局，shadcn/ui 用于可访问 primitives，OmniMAM patterns 用于固化企业 SaaS、表格、表单、资源选择和反馈规则。

迁移成功的标准不是“页面全部改成 utility class”，而是：新增 UI 不再制造随机颜色和重复组件，现有页面能够逐个迁移，业务行为和 SSOT 契约不变，管理后台、AI 工作空间与无限画布拥有一致但适合各自任务密度的视觉语言。
