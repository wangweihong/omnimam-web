---
name: ssot-product-workflow
description: Consume OmniMAM's pinned SSOT safely and with minimum context. Use for omnimam-web product behavior, API integration, error handling, permissions, UI work, frontend refactors, S0 prototypes, or cross-domain Web implementation that must locate and apply released S1/S2 contracts.
---

# SSOT Product Workflow Skill

## 1. Skill 目标

使用分层上下文定位 `omnimam-web` 所需的最小 SSOT 事实集，并只依据当前
pin 的已 release S1/S2 实现正式 Web 功能。

默认读取顺序：

```text
ssot/GLOBAL_CONTEXT.md
-> ssot/CONTEXT_MAP.md
-> 主 Domain 的 context.md
-> 必要的 S1/S2 片段
-> web/AGENTS.md 相关章节
-> 当前实现
```

不要默认加载整个 SSOT、全部 Domain Context、单个 Domain 的全部 S1/S2、
完整 `web/AGENTS.md` 或整个前端目录。

## 2. SSOT Submodule 规则

以 submodule 方式引用 `omnimam-ssot`，推荐路径为 `ssot/`。

- 不要复制一套 SSOT 文档到 Web 仓库长期维护。
- 不要自动追踪 `omnimam-ssot/main`。
- 将 submodule pin 到明确 commit 或 tag。
- 只用已 release 的 S1/S2 进行正式实现。
- 只将未 release 内容用于讨论、评估和隔离的原型探索。
- 不要修改 submodule 来绕过当前 Web 任务中的缺失或冲突。

Context 文件只负责定位，不改变 release 约束。即使 Context 已摘要某项规则，
正式实现仍须核对当前 pin 中对应的已 release S1/S2。

## 3. SSOT_VERSION 规则

在任务开始时只做快速版本检查：

```text
git submodule status ssot
SSOT_VERSION
```

确认：

```text
SSOT_VERSION.commit == ssot submodule commit
```

如果 `SSOT_VERSION` 声明 tag，还要确认 tag 指向当前 submodule commit。

如果不一致：

- 停止正式产品行为、API、错误、权限、S0 接入和跨域实现。
- 不要生成正式 API client，也不要依据不确定版本补充业务逻辑。
- 输出实际 submodule commit、`SSOT_VERSION` commit/tag 和不一致信息。
- 只允许继续已确认不依赖契约且不改变业务语义的纯视觉修改或等价重构。

## 4. SSOT Context Loading

### 4.1 读取 Global Context

开始新的产品功能、业务流程或 Domain 任务时，先读取：

```text
ssot/GLOBAL_CONTEXT.md
```

用它理解整体目标、实施阶段、领域边界和核心对象的事实归属。不要在 Web 层
重新定义业务对象。

当前会话已读取、submodule commit 未变化且任务仍在同一连续上下文时，不要
重复读取。

### 4.2 读取 Context Map

再读取：

```text
ssot/CONTEXT_MAP.md
```

用任务关键词确定主 Domain、判断真实跨域依赖、定位 Domain Context，并找到
最小正式文档集合。不要在未查看 Context Map 时因文件名相似而加载多个 Domain。

### 4.3 读取 Domain Context

按照 `CONTEXT_MAP.md` 给出的路径读取主 Domain 的 `context.md`。不要在本 Skill
中硬编码所有 Domain 目录。

用 Domain Context 确认领域职责、核心对象和规则、边界、上下游、正式事实源、
应读文档和明确不属于该领域的内容。只有当前页面实际展示、调用或修改跨域事实
时，才读取第二个 Domain Context。

### 4.4 按需读取正式 Spec

Domain Context 是摘要和导航，不是正式实现依据。定位后按任务类型读取对应的
已 release S1 章节和 S2 片段。

### 4.5 Context 缺失时严格阻断

产品行为、API、错误、权限、S0 接入或跨域正式任务所需的
`GLOBAL_CONTEXT.md`、`CONTEXT_MAP.md` 或 Domain `context.md` 任一不存在时：

- 停止正式实现并报告缺失路径、当前 commit 和 release/tag。
- 等待 `omnimam-ssot` 发布包含所需 Context 的 release，再更新 pin。
- 不要按相似文件名猜测 Domain，也不要静默恢复旧的全量读取流程。
- 只允许继续已确认不改变产品语义、契约、状态、权限和流程的纯视觉修改或
  行为等价重构。

## 5. Minimum Context Set

普通单 Domain Web 任务的默认上下文控制为：

```text
GLOBAL_CONTEXT.md
CONTEXT_MAP.md
1 个主 Domain context.md
1 个 S1 相关章节
0-2 个 S2 相关片段
web/AGENTS.md 相关章节
当前页面或组件代码
```

不要默认读取完整 `product-spec.md`、`openapi.yaml`、`errors.yaml`、
`permissions.yaml`、全部 Architecture、全部 Domain Context 或整个 `web/`。

优先按标题、关键词、operationId、path、Schema 名称、错误码或权限码定位片段。
如果工具无法按章节读取，可以读取当前相关的完整单文件，但不要扩大到其他无关
文件或 Domain。确需超过默认集合时，先说明当前任务产生的具体依赖。

## 6. Task Classification

按以下流程执行 Web 任务：

1. 将任务归类为产品行为、API 接入、错误处理、权限控制、纯 UI 样式、前端
   重构、S0 原型或跨域功能。
2. 检查 submodule commit 与 `SSOT_VERSION`。
3. 对需要 SSOT 的任务读取 Global Context 和 Context Map。
4. 确定并读取主 Domain Context。
5. 按任务类型选择最少必要的 S1/S2。
6. 按标题和关键词读取 `web/AGENTS.md` 相关实现规则。
7. 检查当前功能已有代码及其现有行为。
8. 实现修改并执行相称的类型检查、测试和构建。
9. 检查是否私自引入契约、状态、权限或跨域关系。
10. 按根 `AGENTS.md` 更新任务记录和 `docs/HANDOFF.md`。

任务同时命中多个类别时，合并各类别真正需要的片段，不要重复读取同一内容。

## 7. 按任务读取 S1/S2

### 7.1 页面产品行为

新增页面或修改流程、业务状态、空态、加载态、异常流程、用户路径或表单交互
语义时，必须读取 Domain Context 和 S1 `product-spec.md` 对应章节。

只在涉及接口、错误码、权限或跨模块关系时，分别读取相关 OpenAPI、errors、
permissions 或 Architecture 片段。

### 7.2 API 接入或修改

新增或修改 API client、参数、响应、分页、上传下载、轮询、SSE、WebSocket 或
接口调用状态时，必须读取：

- Domain Context。
- S1 中对应用户流程和验收规则。
- S2 OpenAPI 中对应 operation、请求和响应 Schema。

只在相关时读取对应错误码、权限码和架构依赖。不要为一个 operation 读取完整
OpenAPI。

### 7.3 错误处理

修改 Toast、页面错误态、字段错误、重试、任务失败提示或错误映射时，必须读取
Domain Context、S1 异常场景和 `errors.yaml` 中相关错误码。

只有涉及接口响应结构时才读取对应 OpenAPI operation。不要无条件读取完整
`errors.yaml`。

### 7.4 权限展示

修改页面入口、菜单、按钮、禁用状态、操作权限或管理员能力时，必须读取 Domain
Context、S1 角色与行为规则以及 `permissions.yaml` 中相关权限码。

只有需要确认用户信息来源或接口返回时才读取对应 OpenAPI。不要在 Web 中新增
权限码。

### 7.5 纯 UI 样式

修改间距、字体、颜色、卡片、弹窗布局、表格外观、视觉层级、响应式或动效，且
不改变业务语义时，默认只读取目标代码和 `web/AGENTS.md` 相关章节。

只有无法确认是否影响状态、权限、操作流程、展示条件或 S1 行为时，才进入完整
Context 定位流程。纯视觉修改不要默认加载 S1/S2。

### 7.6 前端重构

提取组件、重组 hooks、拆分页面、重构 Zustand/TanStack Query、迁移目录或整理
类型时，先读取现有实现和相关 Web 规则。已确认行为等价时，不必重新加载完整
S1/S2，但必须保持请求字段、响应处理、错误分支、权限判断和页面行为不变。

任何一项无法确认时，按对应产品或契约类别加载 Context 和正式 Spec。

### 7.7 Mock 或 S0 原型

先读取 Domain Context、对应 S1 行为并确认原型来源。隔离 S0 原型可以暂不读取
完整 S2，但必须明确：

```text
这是 S0 原型。
不得接入正式生产接口。
不得将 Mock 类型声明为正式契约。
不得覆盖现有正式实现。
```

原型开始接入正式接口时，必须读取对应 S2 operation。

## 8. S1 / S2 使用规则

按职责使用事实源：

```text
已 release S1：产品语义、用户故事、页面行为、业务状态、异常和验收标准
已 release S2：API、Schema、错误码、权限码和接口类型
Domain Context：领域摘要和正式文档定位
Global Context：全局目标、对象归属和领域边界
S0：原型实现起点
web/AGENTS.md：不与 SSOT 冲突的前端实现细节
```

S2 不覆盖 S1 的产品语义。S1 与 S2 冲突时不要自行裁决；先在
`omnimam-ssot` 修正并 release，再更新本仓库 pin 后继续。

禁止只读 OpenAPI 后直接实现页面；涉及产品行为时必须同时读取对应 S1。

## 9. S0 原型代码规则

复制 S0 原型代码前：

1. 读取目标 Domain Context。
2. 读取对应 S1 产品行为。
3. 确认 S1 中记录的原型来源。
4. 判断是否需要对应正式 S2。

复制后代码归本仓库维护。按当前 release S1 修正行为；接入 API 时按当前
release S2 修正类型和调用；移除虚构状态、权限和接口。

不要让 S0 凌驾于 S1/S2，也不要因原型看似完整而跳过 Context 和 S1。

## 10. API、错误码和权限读取规则

读取 OpenAPI 时，优先用 operationId、path 或 Schema 名称定位：

- 当前 operation。
- operation 使用的 request/response Schema。
- 当前 operation 的错误响应。
- 当前页面实际使用的分页或公共结构。

仅在生成整个 Domain API client、检查 Domain 契约一致性、大规模 API 迁移，或
operations 存在大量共享 Schema 依赖时读取完整 OpenAPI。

错误码只读取当前页面、接口或操作涉及的条目；权限码只读取当前入口、按钮、
菜单或操作涉及的条目。生成完整错误映射或权限常量时可以读取完整文件，但要
明确这是生成任务。

API client、正式类型和 mock 数据结构必须基于 OpenAPI；错误码必须来自
`errors.yaml`；权限码必须来自 `permissions.yaml`。

## 11. 禁止私自定义契约

不要在本仓库私自新增或改变：

```text
API 路径
请求字段
响应字段
错误码
权限码
业务状态
核心枚举
跨域对象关系
核心业务流程
```

允许定义不替代服务端事实的纯 UI 展示状态、组件内部状态、本地排序选项、面板
展开状态和临时交互状态。不要用本地枚举替代服务端业务状态或权限。

发现契约缺失时：记录缺失内容，在 `omnimam-ssot` 修正 S1/S2 并 release，
更新 submodule 和 `SSOT_VERSION`，然后继续正式实现。

## 12. SSOT Context 缓存规则

在同一连续会话中，submodule commit 未变化时：

- 不重复读取 `GLOBAL_CONTEXT.md` 或 `CONTEXT_MAP.md`。
- 同一 Domain 不重复读取其 `context.md`。
- 复用已读取且仍覆盖当前任务的 S1/S2 章节。

切换 Domain 时只新增目标 Domain Context 和必要正式片段。submodule commit 变化
时，重新读取 Global Context、Context Map、当前 Domain Context，并检查已使用的
S1/S2 是否变化。

缓存只减少重复读取；不要用旧上下文覆盖新的 SSOT release。

## 13. 更新 SSOT Release 流程

需要新 SSOT release 时：

1. 在 `omnimam-ssot` 完成并 release 所需 S1/S2/Context。
2. 更新 `ssot` submodule 到明确目标 commit/tag。
3. 同步更新 `SSOT_VERSION`。
4. 重新读取 Global、Map 和当前 Domain Context。
5. 重新生成实际受影响的 API client、类型或 mock。
6. 按新 S1/S2 调整 Web，并检查旧接口、字段、错误码和权限码。

不要自动追踪 main，也不要只更新 submodule 或 `SSOT_VERSION` 其中一项。

## 14. 跨域任务读取规则

仅在当前功能实际展示、调用或修改多个领域事实时读取多个 Domain Context。

先通过 Context Map 确定主 Domain，再依据 Domain Context 记录的上下游关系加入
最少的次 Domain。对每个 Domain 只读当前交互需要的 S1/S2 片段。

不要因为对象存在理论关联就加载全部相关领域。例如只有页面确实消费任务结果、
资产投影或执行状态时，才加入对应 Task、Asset 或执行领域，而不是为潜在关系
预加载它们。

## 15. 与 web/AGENTS.md 的关系

本 Skill 负责 SSOT、产品和契约约束；`web/AGENTS.md` 负责 Web 组件、样式、布局
和交互实现。两者必须共同满足。

按任务用标题和关键词读取相关章节，例如：

| 任务 | 相关规则 |
| --- | --- |
| 弹窗或菜单 | 弹窗与菜单 |
| 表单 | shadcn、表单与必填标识 |
| 列表或分页 | 列表与表格 |
| 状态反馈 | 操作反馈、Loading/Empty/Error 相关规则 |
| 按钮或入口 | 图标按钮、权限和架构原则 |
| 页面布局 | 导航与页面标题、详情页布局、响应式规则 |
| 素材选择 | 资源选择器及共享资源列表 |

如果当前文件没有精确同名章节，按标题和关键词定位。不要为了 Token 优化而重写
或默认加载整个 `web/AGENTS.md`。

如果 Web UI 建议与 SSOT 产品语义冲突，以已 release S1/S2 为准；如果 SSOT
没有规定具体 UI 表现，则按 `web/AGENTS.md` 实现。

## 16. Before Implementation

- [ ] 已确认 ssot submodule commit。
- [ ] 已确认 `SSOT_VERSION` commit/tag 一致。
- [ ] 已确定任务类型。
- [ ] 需要 SSOT 时，已通过 `CONTEXT_MAP.md` 确定主 Domain。
- [ ] 需要 SSOT 时，已读取 Global 和主 Domain Context。
- [ ] 已读取必要的 S1 章节和 S2 片段。
- [ ] 已读取 `web/AGENTS.md` 相关章节。
- [ ] 已检查当前实现。
- [ ] 没有加载明显无关的 Domain 或正式文件。
- [ ] 所需 Context 缺失时已停止正式实现，没有静默回退。

## 17. Before Completion

- [ ] 页面行为符合已 release S1。
- [ ] API 调用符合已 release S2。
- [ ] 错误码来自 `errors.yaml`。
- [ ] 权限码来自 `permissions.yaml`。
- [ ] 未新增私有业务状态、API 契约或跨域关系。
- [ ] 未保留与 S1/S2 冲突的 S0 逻辑。
- [ ] 已运行相称的 TypeScript 类型检查、测试和构建。
- [ ] 构建未运行或失败时已记录明确原因。
- [ ] 已记录使用的 SSOT release 和 commit。
- [ ] 已按根 `AGENTS.md` 更新 `docs/HANDOFF.md`。

只修改文档或 Skill 时不要求完整 Web 构建，但必须校验 Markdown、frontmatter、
路径引用、submodule 完整性和实际变更范围。

## 18. 最终规则

```text
omnimam-web 只能消费已 release 的 omnimam-ssot，
不得替代或私自扩展 omnimam-ssot。

默认读取顺序：
GLOBAL_CONTEXT
-> CONTEXT_MAP
-> Domain Context
-> 必要的 S1/S2
-> web/AGENTS.md 相关章节
-> 当前实现

Context 只负责定位，不是正式契约。
普通单 Domain 任务不得默认读取整个 SSOT。

纯 UI 修改优先读取当前代码和 web/AGENTS.md，
只有涉及产品语义时才继续读取 SSOT。

S1 决定产品行为。
S2 决定实施契约。
S0 只能作为原型起点。
web/AGENTS.md 决定不与 SSOT 冲突的前端实现细节。
```
