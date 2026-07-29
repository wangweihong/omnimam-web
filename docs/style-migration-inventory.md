# Legacy 样式迁移清单

## 1. 范围与判定口径

本清单对应样式治理步骤 13，分析以下兼容文件：

- `web/src/styles/legacy/components.css`
- `web/src/styles/legacy/ai-chat.css`

分析基线为 `spec-v1.7.13` 与提交 `cfafecd`。清单只描述迁移目标，
不修改运行时代码、业务语义、权限、状态、接口、数据结构或用户可见文案。

标记口径：

- `是`：该组至少一条规则命中该风险。
- `混合`：同一前缀内既有命中规则，也有不命中规则，迁移时必须按规则复核。
- `否`：静态扫描未发现。
- “硬编码颜色”包含 HEX、RGB/RGBA、HSL/HSLA 等具体色值；消费语义
  Token 的 `var(...)` 不计入。
- “硬编码圆角/阴影”指具体长度、胶囊值或直接阴影值；纯语义 Token 不计入。
- “硬编码字号/行高”指具体长度或无单位数值；`var(--text-*)` 不计入。
- “具体 font-family”只标记具体字体名或 fallback 栈。字体资源、加载策略、
  `unicode-range`、preload 和字体层级不在本阶段处理。
- 优先级为 `P0`（当前共享组件/Assets 迁移阻塞项）、`P1`（下一业务域）、
  `P2`（可后置或依赖专项）。

## 2. `legacy/components.css` 迁移矩阵

| 选择器或前缀 | 所属页面或组件 | 当前引用文件 | 推荐迁移目标 | 迁移风险 | 优先级 | `!important` | 硬编码颜色 | 硬编码圆角/阴影 | 具体 `font-family` | 硬编码字号/行高 | 跨页面作用域 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `.list-toolbar*`, `.list-search-field*`, `.list-select-filter*` | 共享列表 Toolbar | `web/src/components/ui/list.tsx`；Assets、TaskCenter、ApplicationPlatform、Providers、Canvases 等调用方 | CSS Module | 高：跨页工具栏换行、搜索宽度和 leading 空占位必须保持 | P0 | 否 | 否 | 混合 | 否 | 混合 | 是 |
| `.panel`, `.panel h2` | 共享业务 Panel | `web/src/pages/Dashboard.tsx`、`Providers.tsx`、`ApplicationPlatform.tsx`、`ProviderCapabilities.tsx`、`TaskCenter.tsx` | CSS Module | 高：元素类型包含 `div/aside/section`，且页面类与 `.panel` 组合 | P0 | 否 | 否 | 否，使用 Token | 否 | 混合 | 是 |
| `.metric*` | Dashboard 指标 Panel | `web/src/pages/Dashboard.tsx` | CSS Module | 中：与 `.panel/.asset-card/.canvas-card` 共用声明，拆分时不可误删 | P1 | 否 | 混合 | 否，使用 Token | 否 | 混合 | 否 |
| `.asset-card`, `.canvas-card`, `.settings-entry-card*` | 历史业务 Card | Assets、Canvases、Providers、ApplicationPlatform 页面 | CSS Module；适合通用差异时用 CVA | 高：共享声明与各域专属规则相距较远，存在重复定义 | P0 | 否 | 混合 | 混合 | 否 | 混合 | 是 |
| `[data-slot="card-title"]`（当前仅 Provider wrapper 下） | shadcn Card 局部标题差异 | `web/src/components/ui/provider-capability-detail-panel.tsx` | CVA 或调用方局部类 | 中：禁止继续用复杂父级覆盖 shadcn | P0 | 否 | 否 | 否 | 否 | 是 | 否 |
| `.empty-state.compact`, `.empty`, `.task-empty-row` | 共享 EmptyState / 表格空行 | `web/src/components/ui/*table*.tsx`、`dag-run-workbench.tsx`、`ApplicationPlatform.tsx`、`Assets.tsx`、`TaskCenter.tsx` 等 | CSS Module | 高：表格行、整页、紧凑态的 display 和 padding 不同 | P0 | 否 | 混合 | 混合 | 否 | 混合 | 是 |
| `.task-loading-row` | 共享 LoadingState 行 | `web/src/pages/TaskCenter.tsx` 及使用 task 行模式的页面 | CSS Module | 中：必须保留图标、间距、`aria-busy` 与加载时机 | P0 | 否 | 否 | 否 | 否 | 否 | 是 |
| `.error-box*` | `ApiErrorView` / 历史内联错误 | `web/src/components/ApiErrorView.tsx`、`web/src/pages/ApplicationPlatform.tsx`、Assets 弹窗调用方 | CSS Module | 高：普通错误 toast 与阻断/弹窗错误语义不同，不得机械统一 | P0 | 否 | 是 | 是 | 否 | 混合 | 是 |
| `.status`, `.status.{muted,good,bad}` | `StatusBadge` | `web/src/components/StatusBadge.tsx`、`web/src/components/ui/task-schedule-detail.tsx` | CVA + CSS Module | 高：状态到 tone 的映射是业务语义，必须保持现有映射 | P0 | 否 | 是 | 是 | 否 | 是 | 是 |
| `.status-pill*` | Application Platform 历史状态胶囊 | `web/src/pages/ApplicationPlatform.tsx` | 删除（调用统一 `StatusBadge`）或 CSS Module | 高：先核对状态枚举与文案，不得只按颜色合并 | P1 | 否 | 是 | 是 | 否 | 是 | 否 |
| `.tag*`, `.notice` | 标签/提示 | 多个管理页面与 Toast 周边 | CSS Module | 中：Tag 与 Status 视觉相近但语义不同，禁止合并业务 API | P1 | 否 | 是 | 是 | 否 | 是 | 是 |
| `.button*`, `.icon-button*`, `.search` | 旧原生按钮与搜索容器 | `web/src/pages/ApplicationPlatform.tsx`、`Providers.tsx`、`AIChat.tsx` 等 | CVA；迁移到现有 Button/Input | 高：调用方多、disabled/focus/tooltip 约束不同 | P1 | 否 | 是 | 是 | 否 | 混合 | 是 |
| `.list-shell`, `.list-pagination*`, `.table*` | 共享列表容器、表格、分页 | `web/src/components/ui/list.tsx` 与全部管理列表 | CSS Module | 高：列宽、滚动、序号、批量选择和分页不可改变 | P1 | 否 | 混合 | 混合 | 否 | 混合 | 是 |
| `.form-*`, `.field-*`, `.required-mark`, `.dialog-*` | 共享表单与弹窗布局 | `form-layout.tsx`、`ConfirmDialog.tsx`、多个页面表单 | CSS Module；基础差异用 CVA | 高：必填、错误区、768px/85vh 与动作区契约必须保持 | P1 | 否 | 混合 | 混合 | 否 | 混合 | 是 |
| `.toast-*`, `.app-toast*` | 全局 Toast | `web/src/components/ToastViewport.tsx` | CSS Module | 中：固定定位属于全局反馈，但样式归组件 | P1 | 否 | 是 | 是 | 否 | 混合 | 是 |
| `.app-*`, `.shell-*`, `.workspace-*`, `.sidebar*`, `.nav-*`, `.topbar*` | App Shell、导航、Workspace | `web/src/App.tsx`、`WorkspaceHeaderContext.tsx` | layout | 高：跨全部路由、窄屏和 Canvas 沉浸式布局 | P1 | 混合 | 是 | 混合 | 是 | 混合 | 是 |
| `.asset-workspace*`, `.asset-library*`, `.asset-list*`, `.asset-grid*`, `.asset-small-grid*`, `.asset-large-grid*` | Assets 页面外壳与三种视图 | `web/src/pages/Assets.tsx`、`web/src/components/ui/asset-browser.tsx`、`asset-table.tsx` | CSS Module | 极高：三视图、滚轮分页、选择态、快速扫描和响应式耦合 | P0 | 混合 | 是 | 混合 | 混合 | 混合 | 否 |
| `.asset-tile*`, `.asset-row*`, `.asset-card*` | AssetCard / 列表行 | `web/src/components/ui/asset-browser.tsx`、`asset-table.tsx` | CSS Module | 极高：选择、hover、focus、媒体缩略图、操作区和大小视图差异 | P0 | 混合 | 是 | 是 | 否 | 是 | 否 |
| `.asset-hover-*`, `.asset-media-hover-card`, `.asset-preview-*` | Hover 预览 / 内容预览 | `asset-hover-preview.tsx`、`asset-browser.tsx`、`Assets.tsx` | CSS Module | 高：受控内容、延迟打开、加载/失败占位不能改变 | P0 | 混合 | 是 | 是 | 否 | 是 | 否 |
| `.asset-viewer*`, `.asset-filmstrip*`, `.asset-image*`, `.asset-video*`, `.asset-audio*` | 详情 Viewer、缩略带和媒体播放器 | `asset-viewer.tsx`、`asset-media-viewer.tsx`、`Assets.tsx` | CSS Module；第三方播放器覆盖转 vendor | 极高：全屏、键盘、播放器、缩放、亮暗主题与移动端 | P0 | 是 | 是 | 是 | 是（当前语义别名与继承混合） | 是 | 否 |
| `.asset-editor*`, `.asset-markdown*` | 资产编辑器与 Markdown Workspace | `asset-editor-workspace.tsx`、`asset-markdown-workspace.tsx`、`asset-markdown-editor.tsx` | CSS Module；CodeMirror 覆盖转 vendor | 高：动态尺寸、编辑/只读状态、代码字体角色 | P0 | 混合 | 是 | 是 | 是 | 是 | 否 |
| `.asset-upload*`, `.asset-batch*`, `.asset-delete*`, `.asset-dialog*` | 上传队列、批量操作、删除/重命名弹窗 | 对应 `asset-*.tsx` 业务组件 | CSS Module | 高：loading/error/disabled 和危险确认流程不可改变 | P0 | 混合 | 是 | 是 | 否 | 是 | 否 |
| `.asset-storage*`, `.asset-structure*`, `.asset-context*` | 存储详情、结构图、右键菜单 | 对应 `asset-storage-details.tsx`、`asset-structure-view.tsx`、`asset-context-menu-items.tsx` | CSS Module | 高：管理员字段、图结构和菜单焦点行为不同 | P0 | 混合 | 是 | 是 | 是（技术值） | 是 | 否 |
| `.collection-*` | Collection 页面与 Assets 分组 | `AssetCollections.tsx`、`collection-workspace.tsx`、`asset-browser.tsx` | CSS Module | 高：属于 asset-library 但不是 Assets 首页；不得随 `.asset-*` 误删 | P1 | 混合 | 是 | 是 | 否 | 是 | 是 |
| `.artifact-*` | Artifact 表格/登记 | `application-run-artifact-table.tsx`、Assets 详情相关调用方 | CSS Module | 高：跨 application-platform 与 asset-library，所有权和状态语义敏感 | P1 | 否 | 混合 | 混合 | 否 | 混合 | 是 |
| `.provider-*`, `.model-*`, `.engine-*`, `.capability-*`, `.settings-*` | Provider、模型、引擎、能力设置 | `Providers.tsx`、`ProviderCapabilities.tsx`、`ApplicationPlatform.tsx` 及相关 UI 组件 | CSS Module | 高：多个页面共享且存在历史原生控件 | P1 | 混合 | 是 | 是 | 是 | 是 | 是 |
| `.application-*`, `.mapping-summary-*`, `.app-json-*`, `.resource-picker-*` | Application Platform | `ApplicationPlatform.tsx` 及 application 共享组件 | CSS Module | 高：表单、运行历史、资源选择器和 JSON 技术值混合 | P1 | 混合 | 是 | 是 | 是 | 是 | 否 |
| `.workflow-*`, `.comfy-*` | Workflow、Comfy 图与配置器 | `ApplicationWorkflows.tsx`、`workflow-canvas.tsx`、`comfy-workflow-*.tsx` | CSS Module；React Flow 覆盖转 vendor | 极高：图交互、动态坐标、选择/连接/运行状态与大量自定义变量 | P1 | 是 | 是 | 是 | 是 | 是 | 是 |
| `.canvas-*` | Canvas 列表与编辑器 | `Canvases.tsx`、`CanvasEditor.tsx` | CSS Module | 极高：沉浸式布局、画布坐标、响应式、工具条和多种节点状态 | P1 | 是 | 是 | 是 | 是（继承项） | 是 | 是 |
| `.task-*`, `.dag-*` | Task Center 与 DAG Workbench | `TaskCenter.tsx`、`dag-run-workbench.tsx`、`dag-run-observability.tsx`、`task-schedule-detail.tsx` | CSS Module | 极高：状态、时间线、日志、表格、图与多断点混合 | P1 | 是 | 是 | 是 | 是 | 是 | 是 |
| `.react-flow__*` | React Flow 第三方覆盖 | Workflow/Canvas/DAG wrapper 内 | vendor | 高：必须保留明确项目 wrapper，禁止无作用域全局覆盖 | P1 | 是 | 是 | 是 | 否 | 混合 | 是 |
| `.video-js`, `.vjs-*` | video.js 覆盖 | `asset-media-viewer.tsx` 的 `.asset-video-player-host` | vendor | 高：运行时注入类、播放器 focus/controls 行为 | P0 | 是 | 是 | 是 | 否（改为 `--font-ui` 接口） | 是 | 否 |
| `.cm-*`, `.hljs-*`, `.read-only-code-viewer*` | CodeMirror / highlight.js | Markdown 编辑与只读代码查看器 | vendor | 中：第三方类名稳定性与 code 字体角色 | P1 | 混合 | 是 | 是 | 是 | 是 | 是 |
| 无静态引用候选：`.advanced-panel`, `.advanced-toggle`, `.application-detail-layout`, `.application-detail-loading`, `.application-json-preview`, `.asset-meta`, `.asset-result-count`, `.asset-view-switch` 等 | 历史残留候选 | 静态字面量扫描无命中；可能由模板字符串生成 | 删除（逐个复核） | 高：动态 className、状态后缀和第三方运行时类会造成假阴性 | P2 | 混合 | 混合 | 混合 | 混合 | 混合 | 混合 |

## 3. `legacy/ai-chat.css` 迁移矩阵

| 选择器或前缀 | 所属页面或组件 | 当前引用文件 | 推荐迁移目标 | 迁移风险 | 优先级 | `!important` | 硬编码颜色 | 硬编码圆角/阴影 | 具体 `font-family` | 硬编码字号/行高 | 跨页面作用域 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `.s0-ai-page`, `.s0-layout`, `.s0-main`, `.s0-sidebar*` | AI Chat 页面外壳 | `web/src/pages/AIChat.tsx` | CSS Module | 高：桌面/移动布局与侧栏折叠 | P1 | 否 | 是 | 混合 | 否 | 是 | 否 |
| `.s0-topbar*`, `.s0-chat-header*`, `.s0-icon-btn*` | AI Chat 顶栏与操作 | `web/src/pages/AIChat.tsx` | CSS Module；按钮差异用 CVA | 高：icon 按钮 hover/focus/aria 与移动端行为 | P1 | 否 | 是 | 是 | 否 | 是 | 否 |
| `.s0-session*`, `.s0-conversation*` | 会话列表 | `web/src/pages/AIChat.tsx` | CSS Module | 高：selected、hover、rename/delete 状态 | P1 | 否 | 是 | 是 | 否 | 是 | 否 |
| `.s0-messages*`, `.s0-message*`, `.s0-avatar*`, `.s0-bubble*` | 消息流 | `web/src/pages/AIChat.tsx` | CSS Module | 极高：用户/助手分支、Markdown、流式输出、长内容和滚动 | P1 | 否 | 是 | 是 | 否 | 是 | 否 |
| `.s0-markdown*`, `.s0-code*`, `.s0-copy-code*` | Markdown 与代码块 | `web/src/pages/AIChat.tsx` | CSS Module；代码字体改 `--font-code` | 高：语法内容、复制按钮与溢出 | P1 | 否 | 是 | 是 | 否（当前未直接声明） | 是 | 否 |
| `.s0-composer*`, `.s0-input*`, `.s0-send*` | 消息输入区 | `web/src/pages/AIChat.tsx` | CSS Module；控件差异用 CVA | 高：loading/disabled、键盘提交、普通 Textarea 必须保持 UI 字体 | P1 | 否 | 是 | 是 | 否 | 是 | 否 |
| `.s0-settings*`, `.settings-control*` | AI Chat 设置弹层与历史原生控件 | `web/src/pages/AIChat.tsx` | CSS Module；逐步迁移 shadcn 控件 | 高：旧 native control 与 shadcn 并存，不能长期保留双套 | P1 | 否 | 是 | 是 | 否 | 是 | 否 |
| `.s0-empty*`, `.s0-loading*`, `.s0-error*` | AI Chat 空/加载/错误态 | `web/src/pages/AIChat.tsx` | 暂时保留；迁移时复用共享状态组件 | 中：必须区分初始空态、流式加载和请求错误 | P1 | 否 | 是 | 混合 | 否 | 是 | 否 |
| `@media` 下全部 `.s0-*` | AI Chat 响应式 | `web/src/pages/AIChat.tsx` | CSS Module | 高：规则必须与对应组件同迁，禁止只搬桌面样式 | P1 | 否 | 混合 | 混合 | 否 | 混合 | 否 |
| `.page-header`, `.s0-assistant-grid`, `.s0-chip` | 无静态引用候选 | 静态字面量扫描未命中 | 删除（逐个复核） | 中：确认不存在动态拼接后再删除 | P2 | 否 | 混合 | 混合 | 否 | 混合 | 否 |

## 4. 步骤 14 可执行顺序

1. Toolbar：只迁移 `ListToolbar` 所有的 `.list-toolbar*`、leading、controls、
   search/filter 结构；分页与表格留给后续 List 任务。
2. Panel：建立可保留 `div/aside/section` 语义的共享 Panel API，替换全部精确
   `.panel` 调用后删除 `.panel` 与 `.panel h2`。
3. Card：扩展现有 shadcn Card，不创建重复 Card；把历史共享 Card 声明拆回
   对应业务组件，移除剩余 Card slot 覆盖。
4. EmptyState：先区分 table row、page/section、compact 三种呈现，再迁移
   `.task-empty-row`、`.empty-state.compact` 与确认可等价的 `.empty`。
5. LoadingState：迁移 `.task-loading-row` 及与 EmptyState 共用外壳的加载调用，
   不改变请求时机、`aria-busy` 或 loading 文案。
6. ErrorState：以 `ApiErrorView` 为兼容入口，区分阻断性、弹窗内与普通 toast
   场景，删除 `.error-box*` 前搜索直接调用。
7. StatusBadge：保持现有 status → tone 映射，以 CVA/data 属性表达 tone，
   替换直接 `.status` 调用后删除对应 Legacy。

每一步必须独立提交，并在删除前运行精确引用搜索。

## 5. 步骤 15 Assets 切分建议

为避免一个页面 Module 重新成为大号全局文件，建议按现有组件所有权迁移：

- `Assets.module.css`：页面外壳、主工具栏、详情分栏、页面响应式。
- `AssetBrowser.module.css`：三种视图容器、加载更多 footer、滚轮分页承载区。
- `AssetCard.module.css`：Asset tile/row、选择、hover、focus、缩略图与操作区。
- `AssetHoverPreview.module.css`：hover 预览。
- `AssetViewer.module.css` 与 `AssetMediaViewer.module.css`：详情面板、预览、
  filmstrip 和媒体内容；video.js 规则进入有 wrapper 的 vendor 所有权。
- 其他 `asset-*` 共享业务组件使用各自同目录 Module；不属于 Assets 首页范围的
  Collection、Artifact、管理员 Storage 与 Markdown 编辑器规则不得被批量误删。

只有在调用方全部替换且静态搜索为零后，才能删除相应 `.asset-*` 规则。

## 6. 字体迁移记录

当前 Legacy 中需要在所属组件迁移时处理的具体字体声明主要位于：

- Comfy workflow 参数技术值。
- Application JSON/代码字段。
- Task/DAG 日志与只读代码查看器。
- Assets 技术数据与第三方媒体 viewer 周边。

处理规则：

- 普通 UI 使用 `var(--font-ui)`。
- 面向阅读的素材描述使用 `var(--font-content)`。
- ID、Hash、JSON、日志和代码使用 `var(--font-code)`。
- 不改变现有字号、字重和行高，除非另有明确 Bug。
- 本阶段不替换字体资源，不新增字体、preload 或 `unicode-range`，不重新设计
  字体层级。

## 7. 删除安全门

删除任一 Legacy 规则前必须同时满足：

1. 搜索完整选择器及每个 class token。
2. 检查模板字符串、状态后缀、`data-*` 与第三方运行时注入。
3. 检查亮色、暗色、hover、focus-visible、selected、disabled、loading、
   error 与响应式规则。
4. 新样式已由唯一组件或页面所有者导入，不保留第二套长期生效规则。
5. Legacy 总行数、`!important` 和硬编码值没有增长。
6. typecheck、项目现有测试、build 与样式审计通过。
