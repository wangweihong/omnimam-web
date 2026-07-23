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

正式设计、SSOT 边界、组件组织和验收要求见 [`task-center-dag-run-detail-frontend-redesign.md`](./task-center-dag-run-detail-frontend-redesign.md)。
