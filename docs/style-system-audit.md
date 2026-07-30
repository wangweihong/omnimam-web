# OmniMAM Web 样式系统审计

审计日期：2026-07-29

## 1. 依据与边界

- SSOT 固定在已发布 `spec-v1.8.1`，commit
  `d941878d9d32c023e4e1b6fa06693a57bf48afc3`；本轮未改变页面语义、状态、
  权限、空态、错误流程、接口、数据结构或用户文案。
- Web 实现遵循 `web/AGENTS.md`；设计约束遵循 OmniMAM 设计系统的 8px
  间距、资产优先、快速扫描与组件复用原则。
- 步骤 3–9 建立全局 CSS 入口、Cascade Layer、样式文件所有权与字体角色；
  步骤 10 整理基础视觉 Token、旧变量兼容别名和中性颜色重复值；步骤 11
  在其上建立业务组件可消费的语义视觉角色，不迁移具体业务规则，不改变
  现有字体资源行为。

## 2. 当前全局入口与 Cascade Layer

`web/src/main.tsx` 只引入 `web/src/styles/index.css`。页面、组件和第三方库
不再直接引入 CSS。

浏览器 Cascade Layer 固定为：

```text
theme
base
vendor
legacy
layout
components
pages
utilities
```

浏览器 CSSOM 已确认实际产物包含上述顺序，并将各来源放入预期层：

- Tailwind theme、字体接口、主题源值和语义 Token：`theme`
- reset、`html/body` 等文档基础样式：`base`
- React Flow 与 video.js 默认样式：`vendor`
- 旧 `components.css` 与 `ai-chat.css`：`legacy`
- shell、导航、workspace 与布局：`layout`
- Tailwind utilities：`utilities`

`shadcn/tailwind.css` 的 `@custom-variant` 与 `tw-animate-css` 的 `@utility`
是 Tailwind v4 编译期指令，不能嵌套在 `layer(...)` 中。它们由
`styles/vendor.css` 统一包装并保持顶层；其中生成的 utility 仍进入
Tailwind 的 `utilities` layer。所有可由静态 CSS import 管理的第三方普通
选择器均已显式分层。

浏览器 CSSOM 仍可见 6 条第三方运行时注入 selector：video.js 的
`.video-js` / `.vjs-fluid...` 默认尺寸，以及 react-zoom-pan-pinch 的 4 条
内部 CSS Module 规则。这些规则由依赖 JavaScript 创建 `<style>`，无法在
不修改 `node_modules` 或复制依赖实现的前提下套入 Cascade Layer；它们被
记录为 vendor 所有的运行时例外。未发现未分层的 OmniMAM 自有选择器。

## 3. 当前目录与所有权

```text
web/src/styles/
  README.md
  index.css
  fonts.css
  tokens.css
  theme.css
  base.css
  vendor.css
  layout/
    index.css
  legacy/
    components.css
    ai-chat.css
```

强制开发规则见 `web/AGENTS.md` 的“前端样式所有权”；目录内路由摘要见
`web/src/styles/README.md`。当前所有权约定：

- `index.css`：唯一全局入口和 layer 顺序。
- `fonts.css`：只负责未来 `@font-face` 等字体资源声明，不定义语义 fallback
  栈。
- `tokens.css`：定义 `--font-ui`、`--font-content`、`--font-code` 及其
  Tailwind/shadcn 兼容别名，并独占基础 spacing、font-size、font-weight、
  line-height、radius、shadow、neutral color、z-index 和 layout Token；
  同时定义 Step 11 唯一业务语义视觉角色。旧变量只以带 `@deprecated`
  标记的兼容别名保留。
- `theme.css`：light/dark 语义颜色、边框与阴影源值，不承载字体或排版覆盖。
- `base.css`：文档默认值、reset 和字体继承。
- `vendor.css`：第三方 CSS 唯一包装入口。
- `layout/`：应用 shell、导航、workspace 与可复用布局。
- `legacy/`：尚未迁移的共享组件、业务组件和页面规则；禁止增长。
- shadcn 基础组件：使用 Tailwind/CVA；业务组件 CSS Module 进入
  `components` layer。
- 页面 CSS Module：进入 `pages` layer，并只由所属页面导入。
- `utilities`：Tailwind utility 最终覆盖层。

只有 CSS Module 可由所属组件或页面直接导入。新选择器最多两层；禁止新增
全局业务 `[data-slot]` 覆盖和 `!important`。运行时坐标、进度和尺寸可使用
内联 style，固定颜色、字体、间距、圆角和阴影不得使用内联 style。

## 4. 基础 Token 盘点与整理结果

治理分支原始基线（HEAD）的 CSS 源码共有 173 个自定义属性声明、136 个
不同名称；其中 `:root` / `.dark` 有 121 个声明、86 个不同名称。重复含义
主要来自：

- `--text-*` 同时承担旧业务字号变量和 Tailwind 名称；
- `--ui-radius`、`--radius`、`--radius-md` 表达同一 8px 圆角；
- `--shadow` 与 `--shadow-md` 表达同一阴影；
- `--bg`、`--panel`、`--text`、`--muted`、`--accent` 等旧短名与
  `--color-*` / `--ui-*` 语义颜色重叠；
- sidebar、dialog 的旧布局短名缺少统一 `--layout-*` 前缀；
- light/dark 主题反复写入相同 neutral 色值。

步骤 10 建立 73 个受校验的 canonical foundation tokens：

| 类别 | 命名 | 数量 | 说明 |
| --- | --- | ---: | --- |
| spacing | `--space-*` | 12 | 8px 主基准；保留 2px、4px、12px、20px 微调值 |
| font-size | `--font-size-*` | 8 | 保持既有 11/12/13/14/16/18/22/26px 层级 |
| font-weight | `--font-weight-*` | 4 | 保持既有 400/500/600/700 |
| line-height | `--line-height-*` | 6 | 保持既有 Tailwind 1–2 比例 |
| radius | `--radius-*` | 7 | 保持现有 6/8/10/14px，并提供必要 2/4px 与 full |
| shadow | `--shadow-*` | 4 | 保持现有 xs/sm/md/lg 计算值 |
| neutral color | `--color-neutral-*` | 15 | 集中原 light/dark 重复 neutral 和 alpha 值 |
| z-index | `--z-index-*` | 12 | 为布局、浮层、弹窗和反馈提供语义层级 |
| layout | `--layout-*` | 5 | viewport、sidebar 和 dialog 尺寸 |

另保留 38 个带相邻 `@deprecated` 注释的旧变量兼容别名。新代码使用
canonical 名称；别名在全部引用迁移并搜索确认前不删除。`--text-*` 与
`--leading-*` 继续兼容 Tailwind/Legacy，但 authored CSS 分别使用
`--font-size-*` 与 `--line-height-*`。`--ui-space*`、`--ui-radius`、
`--radius`、`--shadow`、旧颜色短名、`--color-danger*` 和旧 sidebar/dialog
名称均保持原计算值。

整理后源码共有 235 个自定义属性声明、202 个不同名称；`:root` / `.dark`
共有 166 个声明、134 个不同名称。数量增加来自补齐可复用 scale 和兼容
桥接，不是新增第二套视觉值。`check:base-tokens` 固定 canonical 值、别名
目标、neutral 主题映射、字体角色关系和 `tokens.css` 独占所有权，并禁止
在 `.dark` 重定义字体或其他非主题 foundation token。

本步骤只将全局 layout 中已存在且数值完全相同的 viewport 和 z-index
常量接到新 Token；Legacy 中的业务局部 z-index、间距、字号、颜色和圆角
没有批量替换。字体只整理已有 size/weight/line-height 接口；字体家族、
资源、加载、unicode-range、preload 和 Variable Font 均未改变。

## 5. 业务语义视觉 Token

步骤 11 在 `tokens.css` 建立 22 个业务角色，每个定义都有紧邻用途说明：

| 类别 | Token | 业务用途 |
| --- | --- | --- |
| Surface | `--surface-app` | 应用画布与页面内容底层 |
| Surface | `--surface-panel` | 元数据面板、检查器与 workspace 侧区 |
| Surface | `--surface-card` | 卡片和业务 Section |
| Surface | `--surface-control` | Input、Select 与紧凑工具控件 |
| Surface | `--surface-hover` | 鼠标与键盘 hover 反馈 |
| Surface | `--surface-selected` | 行、素材、tab 与可选项的持续选中态 |
| Text | `--text-primary` | 标题、标签、值与正文 |
| Text | `--text-secondary` | 强于元数据/提示的辅助内容 |
| Text | `--text-muted` | 元数据、提示与 placeholder |
| Text | `--text-disabled` | 禁用控件、不可用动作与非活动值 |
| Border | `--border-default` | 标准组件与 Section 边界 |
| Border | `--border-subtle` | 已分组 surface 内的低强调分隔 |
| Border | `--border-selected` | 选中、焦点与活动强调边界 |
| Status | `--status-success` | 完成、健康与有效结果 |
| Status | `--status-warning` | 需注意、降级与警告 |
| Status | `--status-error` | 失败、危险与无效结果 |
| Status | `--status-running` | 执行中、处理中与进度状态 |
| Radius | `--radius-control` | Input、Button、Select 等紧凑控件 |
| Radius | `--radius-card` | Card 与业务 Section |
| Radius | `--radius-panel` | 大型面板、检查器与持久侧区 |
| Shadow | `--shadow-panel` | 页面布局内的抬升持久面板 |
| Shadow | `--shadow-overlay` | Dialog、Popover、Menu 与 overlay 内容 |

颜色、边框和状态角色复用 shadcn 兼容的 `--ui-*` 主题源；radius 和 shadow
角色复用步骤 10 canonical foundation。仅补充
`--ui-disabled-foreground` 与 `--ui-border-subtle` 两个缺失主题源，二者在
light/dark 中都引用现有 neutral primitive，没有新增硬编码色值。
`--status-running` 复用当前 primary 主题源，没有擅自引入新的信息蓝色体系。

角色定义只存在于 `tokens.css`，`.dark` 只切换 `theme.css` 中的主题源。
shadcn 的 `--color-*` 映射保持不变；没有建立第二套
`--color-surface-*` 同义变量，也没有在本轮替换任何现有消费者。
`check:semantic-tokens` 校验定义值、用途注释、唯一所有权、light/dark 解析
差异、非主题 Token 不进入 `.dark`，以及 shadcn 核心映射未变。
步骤 11 后源码共有 261 个自定义属性声明、226 个不同名称；相对步骤 10
仅增加 22 个公开业务角色及 light/dark 各 2 个主题源声明。

## 6. Legacy 与质量基线

| 指标 | 步骤 12 前 | 当前 | 变化 |
| --- | ---: | ---: | ---: |
| Legacy CSS 行数 | 10,480 | 10,396 | -84 |
| CSS `!important` | 35 | 32 | -3 |
| CSS 硬编码颜色声明 | 471 | 463 | -8 |
| 直接具体 `font-family` 声明 | 8 | 8 | 0 |
| 全局 `[data-slot]` selector occurrence | 35 | 11 | -24 |

Legacy 构成：

- `legacy/components.css`：8,900 行
- `legacy/ai-chat.css`：1,496 行

步骤 12 删除了已由 Button、Input、Textarea、Select、Dialog 和调用方明确
变体或 utility 替代的规则。首批 24 个全局 `[data-slot]` occurrence 已清零；
剩余 11 个只属于本轮范围外的 Tabs/Card。Legacy 硬编码颜色从 419 降到
411；直接具体字体声明保持 8 条，未新增字体硬编码。

## 7. 验证结果

- Tailwind CSS v4 继续由 `@tailwindcss/vite` 驱动，无传统
  `tailwind.config.js`。
- 浏览器 CSSOM 确认 utilities 最后，shadcn 的本地
  `size-10`、`rounded-xl`、`shadow-none` 等 utility 正常生效。
- CSSOM 顶层普通 selector 只有 6 条已记录的第三方运行时注入规则；没有
  未分层的 OmniMAM 自有 selector。
- AI Chat 的 `.s0-chat-page` Legacy 规则正常生效。
- Canvas Editor 的 React Flow default CSS 和项目覆盖正常生效，节点、边、
  controls 与 minimap 均渲染。
- `--font-ui`、`--font-content`、`--font-code` 已从字体资源边界迁移到
  `tokens.css`；迁移前后生产 CSS 的字体变量、字体/字号/字重/行高声明及
  浏览器计算字体完全一致，构建内既有 `@font-face` 数量保持 `1 → 1`。
- Tailwind CSS v4 使用 `@tailwindcss/vite` 与 CSS-first 配置，没有传统
  `tailwind.config.js`。`tokens.css` 通过 `@theme inline` 将
  `--font-sans` 映射到 `var(--font-ui)`、将 `--font-mono` 映射到
  `var(--font-code)`；这是引用其他 CSS 变量时兼容 Tailwind v4 变量解析
  语义的方式，不维护第二套 fallback 栈。
- 生产 CSS 已确认生成
  `.font-sans{font-family:var(--font-ui)}` 与
  `.font-mono{font-family:var(--font-code)}`。浏览器根节点中
  `--font-sans` / `--font-ui` 和 `--font-mono` / `--font-code` 的计算值
  分别一致；shadcn Button、Input、Select trigger 继续使用原 UI 字体栈，
  字号、字重和行高未变。
- `base.css` 由 `html` 建立 UI 字体继承；body、button、input、select 保持
  `font: inherit`，普通 textarea 只继承字体家族以保留既有字号和行高。
  泛用 code、pre、kbd、samp 使用 `--font-code`。AI Chat 输入框实测只从
  浏览器默认 monospace 切换为 UI 字体，`13.3333px / 400 / 20px` 未改变；
  素材搜索框的字体、字号和行高均未变化。
- 迁移前后生产构建的阻断错误页抽样计算样式完全一致。
- Dashboard 的 body、shell、sidebar、workspace、标题与 panel 抽样计算
  样式完全一致。
- 未发现旧 CSS import 路径或页面/组件级 CSS import 残留。
- `npm run check:base-tokens` 通过：73 个 canonical foundation tokens、
  38 个 deprecated aliases、neutral light/dark 映射与 Token 文件所有权
  均符合约束。
- `npm run check:semantic-tokens` 通过：22 个带用途说明的业务语义视觉
  Token、2 个 light/dark 主题源映射与 shadcn 兼容映射均符合约束。
- 步骤 12 后 `npm run check:semantic-tokens` 通过：25 个带用途说明的业务
  语义视觉 Token；新增 3 个仅用于暗色媒体控制面的 surface/text/border
  角色。
- `tests/style-ownership.test.ts` 自动拒绝首批 shadcn `[data-slot]` 业务覆盖、
  Legacy 行数增长和 `!important` 增长。
- 步骤 10 前后生产 CSS 对比确认 `text-*`、font weight、leading、radius、
  shadow 和 spacing 的代表性 utility 计算值保持一致；主题 neutral alias
  解析为原 light/dark 色值。

项目当前未定义 ESLint、Stylelint 或通用 style-audit 命令，也没有对应
配置，因此执行项目实际存在的 typecheck、test、i18n、build、Token checks，
以及可复现的只读 AST 样式审计。步骤 12 已把首批 selector 与 Legacy/
`!important` 防增长纳入 Vitest；Stylelint、完整审计脚本和 CI 自动化仍是
下一独立任务。

## 8. 遗留风险与后续顺序

### Step 16 Providers 页面迁移（2026-07-30）

- `Providers.tsx` 已使用页面级 `Providers.module.css`，并复用共享
  `Card`、`StatusBadge`、`ListToolbar`、`ListSearchField`、`EmptyState`、
  `ErrorState` 和 `Panel`。
- Providers 独占的列表、搜索、菜单、备注、详情头、模型行、能力/健康图标、
  默认模型卡与 toggle 规则已从 Legacy 删除；误放在全局 layout layer 的
  Providers 三栏布局和响应式规则也已移入页面 Module。
- ProviderCapability、Engine Binding 和 AI Chat 仍在使用的规则均保留；
  `.provider-add-dialog` 因 AI Chat 真实调用未删除。
- Provider 能力色、危险操作色和备注弹窗圆角已集中为语义 Token；页面 Module
  不声明具体颜色或具体字体名。
- Step 16 后 Legacy 为 9,586 行（`components.css` 8,090，
  `ai-chat.css` 1,496），相对本步骤前 9,960 行减少 374 行。
- CSS `!important` 保持 32；全仓硬编码颜色匹配 396 → 392（-4），Legacy
  硬编码颜色匹配 332 → 305（-27）；直接具体 `font-family` 维持 8 → 8。
- `tests/style-ownership.test.ts` 已将 `components.css` 上限降到 8,090，并拒绝
  Providers 选择器重新进入 Legacy 或全局 layout CSS。

本步骤未改变 Model Management API、权限、状态、ProviderCapability、Engine
Binding、用户可见文案或业务流程，也未执行字体资源改造。

### Step 17 Applications 页面迁移（2026-07-30）

- 依据当前已发布 `spec-v1.8.1`（commit
  `d941878d9d32c023e4e1b6fa06693a57bf48afc3`）核对了 Application、
  ApplicationVersion、EngineInstance、EngineCapabilityBinding、权限、状态、
  错误与前端边界；未修改 API、Schema、状态枚举、权限判断或 Engine 资格逻辑。
- `ApplicationPlatform.tsx` 的 Applications 列表、详情、版本/运行列表和运行
  弹窗 Engine 选择触发区已迁入页面级 `Applications.module.css`，复用现有
  Button、Tooltip、LoadingState、EmptyState、StatusBadge 与列表基础组件。
- Application 名称与页面内容显式使用 `--font-ui`；Capability ID、版本值、
  Template Version ID、AtomicTask ID 和 revision 使用 `--font-code`。未改字体
  文件、fallback、unicode-range、preload 或 Variable Font。
- Applications 不再消费与 Tailwind utility 同名的全局 `.table` /
  `.table-row`；页面 Module 自己维护稳定 grid、横向滚动宽度和响应式详情布局。
- 唯一全局入口仍是 `styles/index.css`；其 import 已移到 `main.tsx` 首位，确保
  Vite dev 环境在任何 CSS Module 前注册固定 Cascade Layer 顺序。自动化测试
  已锁定该顺序。
- 删除 `.application-platform-app-row`、`.application-run-row` 和
  `.application-detail-grid` Legacy 规则；`components.css` 8,090 → 8,067，
  `ai-chat.css` 保持 1,496，Legacy 总量 9,586 → 9,563（-23）。
- CSS `!important` 32 → 32；统一正则下全仓 CSS 硬编码颜色 389 → 389，Legacy
  硬编码颜色 303 → 303；直接具体 `font-family` 8 → 8。Applications Module
  没有硬编码颜色、具体字体名、`!important` 或固定内联样式。
- 浏览器检查覆盖桌面列表、390×844 移动列表、首次加载、搜索空态、阻断错误、
  已发布版本、运行弹窗、Engine 自动选择、可用 Engine、场景不兼容禁用 Engine
  和未选择时禁用确认。移动视口无 body 横向溢出，宽表只在列表 viewport 内滚动。
- typecheck、45 个 Vitest 文件（191 tests）、生产 build、base/font/semantic
  Token checks、i18n 和 `git diff --check` 均通过。构建仅保留既有大 chunk 警告。
  仓库仍未提供 ESLint、Stylelint 或通用 `style-audit` 配置/脚本，因此无法执行
  这些不存在的命令；本步骤执行了现有 Token checks、style-ownership 测试和
  可复现静态计数作为样式审计。

本步骤有受控可见变化：列表恢复为预期的单行列对齐与局部横向滚动，首次加载
明确显示共享 LoadingState，运行弹窗摘要和 Engine 选择触发器不再挤压；未做
视觉重设计，也未改变用户可见文案或业务语义。

### Step 18 Canvas 编辑器迁移（2026-07-30）

- 依据已发布 `spec-v1.8.1` 的 workflow-canvas S1/S2 核对 CanvasNodeRun
  状态、端口和运行投影语义；未修改节点、连线、拖拽、缩放、权限、接口、
  Schema、状态枚举、空态、错误流程或用户可见文案。
- `CanvasEditor.tsx` 的 Canvas Shell、浮动顶部工具栏、左右面板、端口详情和
  自有状态展示迁入 `CanvasEditor.module.css` 的 `pages` layer；可复用节点、
  端口和节点内配置迁入 `workflow-canvas.module.css` 的 `components` layer。
- 节点外壳使用 `data-status` 和 `data-selected` 表达运行与选中态；节点标题使用
  `--font-ui`，节点类型/version、端口名、端口类型、参数 key 和诊断标识使用
  `--font-code`，没有把整节点改为等宽字体。
- React Flow 默认 CSS 继续由 `vendor.css` 唯一导入；Canvas 专属的 background、
  edge、Controls 和 MiniMap 覆盖使用 `.omnimam-canvas-flow` /
  `.omnimam-canvas-edge` 明确作用域并进入 `vendor` layer，无 `!important`。
- Canvas 应用壳的 workspace/header 与窄屏导航规则迁入 `styles/layout/`；运行时
  节点进度宽度继续使用内联 style，固定颜色、间距、圆角、边框和阴影改用
  既有语义 Token。
- 删除 604 行 Canvas 专属 Legacy 规则；`components.css` 8,067 → 7,463，
  `ai-chat.css` 保持 1,496，Legacy 总量 9,563 → 8,959。Canvas Dialog/form
  规则和仍被 Application Workflows 使用的 `.workflow-run-list` 保留。
- `tests/style-ownership.test.ts` 已将 `components.css` 上限降至 7,463，并拒绝
  Canvas editor 选择器或 `.shell-canvas` 回流 Legacy，同时校验 vendor wrapper。
- 原 Canvas 背景、节点边框、青绿色强调、图标色和阴影已集中为主题/语义
  Token；浏览器计算样式确认仍为原 `#f6f8fa` 背景、`#b7c2ca` 节点边框、
  8px 节点圆角和原节点阴影，没有因改用通用 Token 发生视觉漂移。
- CSS `!important` 32 → 32；统一正则下全仓 CSS 硬编码颜色 371 → 362（-9），
  Legacy 硬编码颜色 305 → 274（-31）；直接具体 `font-family` 8 → 8。新增
  Canvas CSS Modules 和 vendor wrapper 均无硬编码颜色、具体字体名或
  `!important`。
- typecheck、45 个 Vitest 文件（192 tests）、生产 build、base/font/semantic
  Token checks、i18n 和 `git diff --check` 均通过。构建仅保留既有大 chunk
  警告；仓库仍无 ESLint、Stylelint 或通用 `style-audit` 配置/脚本。
- 浏览器检查覆盖 1280×720 桌面 Canvas、节点选中 `data-selected`、4 个节点、
  3 条 edge wrapper、左节点目录、右运行记录、React Flow Controls/MiniMap，
  以及 390×844 移动 Canvas 和左抽屉；均无 document/body 横向溢出或控制台错误。
  移动 Canvas 移除了被通用 layout layer 误加的 18px workspace padding，恢复
  既有全屏画布意图，Canvas 可用宽度为 326px，抽屉宽度为 302px。

- `legacy/components.css` 仍跨共享组件和多个业务域，修改影响面大。
- Legacy 中仍有 32 个 `!important`、274 个硬编码颜色匹配和 11 个
  `[data-slot]` occurrence；剩余 slot 只涉及 Tabs/Card。
- 仍使用旧原生表单控件的 Provider/AI Chat 区域已显式增加
  `.legacy-native-controls` 边界；Application Platform 的 shadcn 控件不再
  继承这组宽泛规则。
- ComfyUI 等其他 React Flow 业务覆盖、video.js、CodeMirror/highlight.js 的
  项目覆盖仍位于 Legacy，尚未按各自业务 wrapper 拆分。
- video.js 与 react-zoom-pan-pinch 的 6 条运行时注入规则无法由静态
  `vendor.css` 分层；如未来必须实现零未分层第三方规则，需要评估替换依赖
  或由构建工具专门转换，不能修改 `node_modules`。
- Stylelint、通用样式审计脚本和前端 Docker CI gate 已在 Step 20 建立；
  Legacy/`!important` 防增长继续由 `tests/style-ownership.test.ts` 覆盖。

### Step 20 Stylelint 接入（2026-07-30）

- 使用实际包管理器 npm 安装 Stylelint 17、recommended CSS 正确性基线和
  Tailwind CSS v4 指令兼容配置；普通 CSS、CSS Modules、`@theme` 和
  `@custom-variant` 均纳入检查。
- 显式启用 `declaration-no-important`、`selector-max-compound-selectors: 3`、
  `selector-max-specificity: 0,3,0`、未知属性、重复属性和无效十六进制颜色检查。
- CSS Modules 允许 camelCase、`composes`、`:global` / `:local`，但新
  `font-family` 只能引用 `--font-ui`、`--font-content` 或 `--font-code`。
  `fonts.css`、`tokens.css`、`base.css`、Legacy 与 vendor 保留明确例外。
- `legacy/**` 和 `vendor.css` 暂时允许其既有 `!important`、复杂选择器与具体
  字体债务。非 Legacy 存量超限选择器使用紧贴规则的 Stylelint baseline 注释，
  未对整个文件永久关闭规则。
- 新增 `stylelint`、`stylelint:fix`、`style:audit` 和统一 `lint` 脚本；前端
  Docker builder 在生产 build 前执行 `npm run lint`，形成自动化门禁。
- 配置自检覆盖有效 CSS Module/Tailwind v4 输入，并证明新 `!important`、具体
  字体、复杂/高特异性选择器、未知属性、重复属性和无效颜色都会失败。
- 本步骤不删除 Legacy 规则、不修改 CSS 声明值：Legacy 8,162 → 8,162 行，
  `!important` 32 → 32，统一扫描下硬编码颜色 338 → 338，具体
  `font-family` 12 → 12。无视觉、业务语义、权限、状态、接口或字体资源变化。

### Step 21 parser-backed style audit（2026-07-30）

- 新增 `web/scripts/style-audit.mjs`，使用 PostCSS、selector parser 和 value
  parser 统计 CSS，使用 TypeScript AST 统计 JSX/TSX 显式 `style` 属性；注释、
  选择器 ID 和 `url(#fragment)` 不会被误计为颜色。
- 报告固定区分 `legacy / vendor / fonts / tokens / base / business`，覆盖
  `!important`、hex、rgb/rgba/hsl/hsla、硬编码圆角/阴影、深层选择器、全局
  `[data-slot]`、Legacy 行数、内联 style、CSS 规模和全部字体治理指标。
- `scripts/style-audit-baseline.json` 只对现有 Legacy 和业务 CSS 技术债设置
  increase-only budget。内联 style、`font-size`、`line-height`、CSS 文件/行数、
  `@font-face` 和字体资源 URL 仅统计，不作为默认失败条件。
- `style:audit` 输出终端报告并启用 `--fail-on-increase`；
  `style:audit:json` 输出 JSON。原 Step 20 检查移至 `style:governance`，聚合
  `lint` 和 Docker CI gate 仍同时执行 Stylelint、治理检查和新审计器。
- 本步骤只增加治理工具和开发依赖，不删除 Legacy 规则，不改变 CSS 声明、字体
  资源、运行时行为、业务语义、权限、状态、接口或用户可见文案。

下一步按共享基础组件或单一业务域继续渐进迁移，每次替换后在同一变更中删除
对应 Legacy 规则，并先搜索全部引用；本轮不执行该下一步。

## 9. 核心审计命令

```bash
rg -n '\.css' web/src web/vite.config.ts web/package.json
find web/src/styles -type f -maxdepth 3 -print
wc -l web/src/styles/legacy/components.css web/src/styles/legacy/ai-chat.css
rg -n '!important' web/src/styles --glob '*.css'
rg -n 'font-family\s*:|fontFamily\s*:|font-\[' web/src --glob '*.css' --glob '*.tsx' --glob '*.ts'
rg -n 'react-flow__|\.vjs-|video-js|\.cm-|\.hljs-' web/src/styles --glob '*.css'
npm --prefix web run check:font-tokens
npm --prefix web run check:base-tokens
npm --prefix web run check:semantic-tokens
npm --prefix web run stylelint
npm --prefix web run style:governance
npm --prefix web run style:audit
npm --prefix web run style:audit:json
npm --prefix web run lint
npm --prefix web test -- src/components/ui/primitive-style-variants.test.tsx tests/style-ownership.test.ts
npx vite build --outDir /tmp/omnimam-cascade-after
```
