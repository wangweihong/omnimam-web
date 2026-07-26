基于 OmniMAM 产品定位设计新的前端 Design System。

产品定位：

OmniMAM 是 AI Capability Hub，不是传统后台。

设计目标：

参考：
- ComfyUI
- Figma
- Linear
- Vercel
- VSCode


要求：

1. 保留左侧全局导航

2. 页面分两类：

A. Management UI
例如：
- 模型管理
- 用户设置
- Provider管理

特点：
- 表格
- 表单
- CRUD


B. AI Workspace UI
例如：
- 无限画布
- 工作流编辑
- 应用模板
- 素材创作


特点：
- 深色主题
- Canvas
- Node
- Panel
- Command


定义：

- Color token
- Typography
- Spacing
- Radius
- Shadow
- Component规范

输出 markdown。

## Frontend internationalization

Web 支持 `zh-CN` 与 `en-US`，使用 `i18next`、`react-i18next` 和 `i18next-browser-languagedetector`。初始化入口位于 `web/src/i18n`，并在 React 渲染前完成资源加载。翻译资源按 `common`、`application-platform`、`task-center`、`asset-library`、`ai-chat`、`canvas`、`model-management` namespace 分区，两种语言必须保持 key、插值参数和非空值一致。

语言偏好为 `system | zh-CN | en-US`，存储键为 `omnimam-ui-language`。`system` 只在浏览器首选语言为英文时选择 `en-US`，其他语言回退 `zh-CN`；系统语言变化时同步更新。每次语言变化同时更新 `<html lang>`。全局语言菜单与主题菜单并列，折叠侧栏中纵向排列，展开侧栏和移动端并排展示。

共享本地化接口包括 `useLanguage()`、`formatDateTime()`、`formatNumber()`、`getLocalizedErrorMessage()`、`getStatusLabel()` 和 `getTaskDisplayName()`。日期、数字、状态、错误、Toast、Tooltip、可访问名称和 Zod 校验不得绕开这些接口或写死 locale。Zod schema 必须使用运行时工厂，确保切换语言后生成当前语言的校验消息。

Task Center 系统资源名称只消费 `spec-v1.7.3` 响应中的 `name_i18n`。`getTaskDisplayName()` 按当前 UI locale 读取服务端映射，映射缺失、为空或不包含当前语言时回退原 `name`；不得根据 `system_key`、`reconcile_ref`、`function_ref`、`created_by` 或名称文本猜测翻译。用户自定义名称、无系统名称元数据的历史资源、跨域未携带 `name_i18n` 的任务摘要，以及用户输入、聊天内容、文件名、Prompt、日志、JSON、品牌名和代码标识均保持原样。

`npm run check:i18n` 是必需质量门禁，负责检查 catalog parity、插值 parity、非空值、英文目录残留中文/迁移器异常文本，以及生产 TS/TSX 中遗漏的硬编码中文。新增或修改可见文案必须同步更新两种语言资源并通过该命令。

## Task Center DAG 运行工作台

DAG 运行详情属于高密度、强交互的运行工作台，不使用固定 20/80 详情页比例。页面以只读 DAG 图谱为主体，通过可调整节点检查器下钻 AtomicTask、Attempt、持久事件、脱敏日志、输入输出和制品引用；精确时间线直接消费 Task Center 规范化区段。

素材完整详情的处理记录表按 representation 行提供局部展开。具备 `asset.representation.read` 时刷新表现形式详情；仅具备管理员 `asset.storage.read` 时才继续读取 Blob 与 StorageBackend。`object_key`、`root` 和 `config` 只在管理员展开面板中呈现，避免敏感物理定位进入普通素材摘要，并避免详情页初始加载产生全量存储链路请求。

素材查看器采用独立的 AI Workspace 布局：深色预览舞台、可调整元数据侧栏、虚拟化缩略条以及预览/结构双模式。缩略条展示缩略图或媒体类型占位、素材名称和当前项选中边框，不额外显示媒体类型色点；音频与视频项在中心叠加非交互播放标志。鼠标指针位于缩略条区域时，滚轮向下或向右切换下一项，向上或向左切换上一项，并通过短节流避免触控板单次手势跨越多项；缩略条外的滚轮事件不参与素材切换。完整详情位于 `/assets/library/:assetId/details`，通过查询参数和路由 state 返回同一素材与原浏览上下文。视频播放统一交由 Apache-2.0 许可的 Video.js 管理，受控访问 URL 以 Representation MIME type 明确构造成 source，避免无扩展名签名 URL 被错误分类；Video.js 负责实时进度、拖动、暂停/播放、全屏、画中画，控制栏显示当前时间/总时长而非负数剩余时间，并把唯一的非 inline `VolumePanel` 放在进度条右侧。暂停态显示中央恢复播放标记，帧查看等占位能力收纳在视频工具菜单中，素材切换保持方向键导航且视频交互控件获得焦点时不触发素材切换。图片、视频、音频、文档和 PDF 可以进入只读编辑能力预览；图片不再展示不可用的“编辑图片”，而是在图片工具栏内提供带 Tooltip 和可访问名称的“进入编辑模式”图标按钮，视频入口同样并入视频工具区。仅关闭与工具分类切换可用，所有会改变内容或保存版本的动作在正式编辑契约发布前保持禁用，不伪造处理结果。

正式设计、SSOT 边界、组件组织和验收要求见 [`task-center-dag-run-detail-frontend-redesign.md`](./task-center-dag-run-detail-frontend-redesign.md)。
